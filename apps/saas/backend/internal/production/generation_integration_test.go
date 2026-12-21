//go:build integration

package production

import (
	"context"
	"encoding/json"
	"errors"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"os"
	"testing"
	"time"
)

type executeFunc func(context.Context, operation) outcome

func (f executeFunc) Execute(ctx context.Context, o operation) outcome { return f(ctx, o) }
func testGeneration(t *testing.T, s *Service, a, b primitive.ObjectID, boardID, seriesID, nextID string, api func(primitive.ObjectID, string, string, string, int) map[string]any) {
	ctx := context.Background()
	g := s.gen
	tenants := g.db.Collection("tenants")
	_, err := tenants.UpdateOne(ctx, bson.M{"_id": b}, bson.M{"$set": bson.M{"isRoot": true}})
	must(t, err)
	encode := func(v any) string { data, e := json.Marshal(v); must(t, e); return string(data) }
	wallet := func(want int64) {
		var account struct {
			Balance   int64 `bson:"simulationCredits"`
			Purchased int64 `bson:"purchasedCredits"`
		}
		must(t, tenants.FindOne(ctx, bson.M{"_id": a}).Decode(&account))
		if account.Balance != want || account.Purchased != 0 {
			t.Fatalf("balance %v expected %d", account, want)
		}
	}
	const routes = "generation/routes"
	api(a, routes, "", "", 403)
	d := Route{ID: "GOOGLE", Model: "gemini-3.1-flash-image", Quality: 99, Enabled: true, Credits: 15, Micros: 10, Daily: 20, Monthly: 30, Limit: 3, Commercial: true, License: "verified simulation", ValidUntil: time.Now().Add(time.Hour)}
	api(b, routes, encode(d), "", 200)
	d.ID = "FAL"
	d.Model = "flux-schnell"
	d.Quality = 60
	d.Credits = 8
	d.Daily = 10
	api(b, routes, encode(d), "", 200)
	r := Request{Kind: "image", Board: boardID, Mode: "cinematic", Max: 15, Commercial: true}
	quote := func(key string, status int) map[string]any {
		return api(a, "generation/quotes", encode(r), key, status)
	}
	first := quote("quote", 200)["id"].(string)
	if quote("quote", 200)["id"] != first {
		t.Fatal("quote duplicated")
	}
	r.Max = 7
	quote("quote", 409)
	quote("under", 409)
	r.Max = 15
	api(b, "generation/quotes", encode(r), "foreign", 404)
	path := "generation/" + first
	api(b, path, "", "", 404)
	api(a, path+"/confirm", `{"credits":8}`, "", 409)
	for i := 0; i < 2; i++ {
		api(a, path+"/confirm", `{"credits":15}`, "", 200)
	}
	wallet(9985)
	var claimed operation
	g.engine = executeFunc(func(ctx context.Context, o operation) outcome {
		if o.Selected.ID == "GOOGLE" {
			return outcome{declined: true}
		}
		claimed = o
		return simulator{}.Execute(ctx, o)
	})
	tick := func() { must(t, s.generationTick(ctx, time.Now().UTC())) }
	tick()
	tick()
	if claimed.ID.Hex() != first || claimed.Selected.Cost != 10 {
		t.Fatal("missing fallback")
	}
	if !errors.Is(g.complete(ctx, claimed, outcome{}, "image.png"), conflict) {
		t.Fatal("duplicate settlement")
	}
	wallet(9992)
	status := api(a, path, "", "", 200)
	if status["releasedCredits"] != float64(7) || status["status"] != "settled" {
		t.Fatal(status)
	}
	f, err := s.result(operation{Tenant: a, ID: claimed.ID, State: "settled", Request: r, Output: "image.png"})
	must(t, err)
	f.Close()
	must(t, os.Remove(f.Name()))
	api(a, path+"/output", "", "", 404)
	quote("capped", 409)
	if quote("quote", 200)["status"] != "settled" {
		t.Fatal("media loss reset ledger")
	}
	d.ID = "VOICE"
	d.Model = "eleven_multilingual_v2"
	d.Voices = map[string]string{"voice1": "test"}
	d.Daily = 50
	d.Monthly = 50
	d.Credits = 1
	api(b, routes, encode(d), "", 200)
	r.Kind = "voice"
	var ids []string
	for _, key := range []string{"race1", "race2"} {
		id := quote(key, 200)["id"].(string)
		ids = append(ids, id)
		api(a, "generation/"+id+"/confirm", `{"credits":5}`, "", 200)
	}
	g.engine = executeFunc(func(context.Context, operation) outcome { return outcome{} })
	done := make(chan error, 2)
	for range ids {
		go func() { done <- s.generationTick(ctx, time.Now().UTC()) }()
	}
	for range ids {
		if e := <-done; e != nil && !errors.Is(e, conflict) && !errors.Is(e, mongo.ErrNoDocuments) {
			t.Fatal(e)
		}
	}
	if e := s.generationTick(ctx, time.Now().UTC()); e != nil && !errors.Is(e, mongo.ErrNoDocuments) {
		t.Fatal(e)
	}
	var review string
	for _, id := range ids {
		state := api(a, "generation/"+id, "", "", 200)["status"]
		if state == "review" && review == "" {
			review = id
		} else if state != "released" {
			t.Fatal(state)
		}
	}
	if review == "" {
		t.Fatal("missing review")
	}
	wallet(9987)
	resolve := "generation/" + review + "/reconcile"
	proof := `{"tenantId":"` + a.Hex() + `","decision":"unbilled","evidence":"fake invoice"}`
	api(a, resolve, proof, "", 403)
	api(b, resolve, proof, "", 200)
	api(b, resolve, proof, "", 409)
	wallet(9992)
	d.ID = "PLAN"
	d.Model = "gpt-4o-mini"
	d.Credits = 10000
	api(b, routes, encode(d), "", 200)
	r = Request{Kind: "plan", Series: seriesID, Script: "Morning.", Max: 10000, Mode: "economy"}
	id := quote("poor", 200)["id"].(string)
	api(a, "generation/"+id+"/confirm", `{"credits":10000}`, "", 402)
	d.Credits = 2
	api(b, routes, encode(d), "", 200)
	id = quote("plan", 200)["id"].(string)
	api(a, "generation/"+id+"/confirm", `{"credits":2}`, "", 200)
	g.engine = simulator{}
	tick()
	draft := api(a, "generation/"+id+"/output", "", "", 200)
	api(a, "series/"+seriesID+"/storyboards", encode(draft), "managed-plan", 202)
	wallet(9990)
	// A process exits after POST acceptance. Recover the remote ID and only poll.
	d.ID = "MOVIE"
	d.Daily = 100
	d.Monthly = 100
	d.Model = "gen4.5"
	d.Credits = 2
	api(b, routes, encode(d), "", 200)
	r = Request{Kind: "video", Board: boardID, Mode: "balanced", Max: 8}
	movieRoute := d
	id = quote("movie", 200)["id"].(string)
	api(a, "generation/"+id+"/confirm", `{"credits":8}`, "", 200)
	g.engine = executeFunc(func(context.Context, operation) outcome { return outcome{pending: true, remote: "known-task"} })
	tick()
	restarted, e := Open(ctx, g.db, s.client, s.root)
	must(t, e)
	restarted.gen.engine = executeFunc(func(ctx context.Context, o operation) outcome {
		if o.Remote != "known-task" {
			t.Fatal("lost task ID")
		}
		return simulator{}.Execute(ctx, o)
	})
	must(t, restarted.generationTick(ctx, time.Now().UTC().Add(time.Minute)))
	if api(a, "generation/"+id, "", "", 200)["status"] != "settled" {
		t.Fatal("poll failed")
	}
	wallet(9982)
	// A real local chapter from a specifically selected video, dialogue and sync.
	g.engine = simulator{}
	videoID := id
	d.Daily = 1000
	d.Monthly = 1000
	d.ID = "DIALOGUE"
	d.Model = "gpt-4o-mini-tts"
	d.Credits = 1
	api(b, routes, encode(d), "", 200)
	d.ID = "SYNC"
	d.Model = "sync-lipsync-v2"
	api(b, routes, encode(d), "", 200)
	r = Request{Kind: "voice", Board: boardID, Mode: "balanced", Max: 50, Pin: "gpt-4o-mini-tts"}
	batch := api(a, "generation/dialogue", encode(r), "all-lines", 200)
	delete(batch, "items")
	voiceID := batch["ids"].([]any)[0].(string)
	batch["credits"] = 6
	api(a, "generation/reserve", encode(batch), "", 409)
	batch["credits"] = 5
	for range 2 {
		api(a, "generation/reserve", encode(batch), "", 200)
	}
	wallet(9977)
	tick()
	r = Request{Kind: "lipsync", Board: boardID, Mode: "balanced", Max: 5, Audio: voiceID, Video: videoID}
	syncID := quote("sync", 200)["id"].(string)
	api(a, "generation/"+syncID+"/confirm", `{"credits":4}`, "", 200)
	tick()
	wallet(9973)
	in := exportRequest{Title: "Rain", Episode: 1, RightsConfirmed: true, Chapters: []chapter{{Board: boardID, Shots: []pick{{Video: videoID, Voice: voiceID, Sync: syncID}}}}}
	api(b, "exports", encode(in), "x", 404)
	in.Commercial = true
	api(a, "exports", encode(in), "rights", 409)
	in.Commercial = false
	quota := g.quota
	g.quota = 1
	// Use the same instance as the worker to check a restrictive configured cap.
	if _, e := s.queueFilm(ctx, a, a, "tiny", in); !errors.Is(e, noFunds) {
		t.Fatal(e)
	}
	g.quota = quota
	t.Setenv("STUDIO_EXPORTS_PAUSED", "true")
	api(a, "exports", encode(in), "paused", 503)
	t.Setenv("STUDIO_EXPORTS_PAUSED", "false")
	job := api(a, "exports", encode(in), "my-cut", 200)
	exportID := job["id"].(string)
	if exportID != api(a, "exports", encode(in), "my-cut", 200)["id"] {
		t.Fatal("duplicate export")
	}
	pathExport := "exports/" + exportID
	api(b, pathExport, "", "", 404)
	in.Episode = 2
	api(a, "exports", encode(in), "my-cut", 409)
	must(t, s.filmTick(ctx, time.Now()))
	if got := api(a, pathExport, "", "", 200); got["done"] != float64(1) {
		t.Fatal(got)
	}
	t.Setenv("GENERATION_MODE", "off")
	disabled, e := Open(ctx, g.db, s.client, s.root)
	must(t, e)
	if disabled.gen != nil {
		t.Fatal("generation rollback")
	}
	t.Setenv("GENERATION_MODE", "simulate")
	must(t, os.Remove(s.root+"/"+a.Hex()+"/exports/"+exportID+"/"+part(0)))
	for range 3 {
		must(t, restarted.filmTick(ctx, time.Now()))
	}
	if got := api(a, pathExport, "", "", 200); got["state"] != "completed" {
		t.Fatal(got)
	}
	oidExport, _ := primitive.ObjectIDFromHex(exportID)
	var finished film
	must(t, g.films.FindOne(ctx, bson.M{"_id": oidExport}).Decode(&finished))
	dir, e := s.filmDir(finished, false)
	must(t, e)
	data, e := os.ReadFile(dir + "/captions.srt")
	must(t, e)
	if string(data) != "1\n00:00:00,000 --> 00:00:04,000\nlea: Wait.\n\n" {
		t.Fatal(string(data))
	}
	must(t, verifyDuration(ctx, dir+"/movie.mp4", 4))
	must(t, s.filmTick(ctx, time.Now().Add(8*24*time.Hour)))
	if _, e = os.Stat(dir); !os.IsNotExist(e) {
		t.Fatal("cleanup failed")
	}
	if e = g.db.Collection("tenants").FindOne(ctx, bson.M{"_id": a, "exportBytes": 0}).Err(); e != nil {
		t.Fatal("quota release", e)
	}
	if api(a, "generation/"+syncID, "", "", 200)["status"] != "settled" {
		t.Fatal("ledger deleted")
	}
	// A second episode reuses the cast revision and a new silent chapter.
	r = Request{Kind: "video", Board: nextID, Mode: "economy", Max: 8}
	quote("unapproved", 404)
	api(a, "productions/"+nextID+"/approve", "{}", "", 200)
	expired := quote("oldPrice", 200)["id"].(string)
	expiredID, e := primitive.ObjectIDFromHex(expired)
	must(t, e)
	updated, e := g.ops.UpdateOne(ctx, bson.M{"tenant": a, "_id": expiredID}, bson.M{"$set": bson.M{"expires": time.Now().Add(-time.Minute)}})
	must(t, e)
	if updated.ModifiedCount != 1 {
		t.Fatal("expiry fixture missing")
	}
	api(a, "generation/"+expired+"/confirm", `{"credits":8}`, "", 409)
	wallet(9973)
	// A new price cannot silently exceed the original limit.
	movieRoute.Credits = 3
	api(b, routes, encode(movieRoute), "", 200)
	quote("over-limit", 409)
	r.Max = 12
	nextVideo := quote("nextVideo", 200)["id"].(string)
	api(a, "generation/"+nextVideo+"/confirm", `{"credits":8}`, "", 409)
	wallet(9973)
	for range 2 {
		api(a, "generation/"+nextVideo+"/confirm", `{"credits":12}`, "", 200)
	}
	wallet(9961)
	tick()
	in.Chapters = append(in.Chapters, chapter{Board: nextID, Shots: []pick{{Video: videoID}}})
	api(a, "exports", encode(in), "wrong-source", 409)
	in.Chapters[1].Shots[0].Video = nextVideo
	two := api(a, "exports", encode(in), "episode-two", 200)
	must(t, s.filmTick(ctx, time.Now()))
	if api(a, "exports", encode(in), "episode-two", 200)["id"] != two["id"] {
		t.Fatal("duplicate after restart")
	}
	if two["count"] != float64(2) || two["seconds"] != float64(8) {
		t.Fatal(two)
	}
	for range 2 {
		must(t, restarted.filmTick(ctx, time.Now()))
	}
	if api(a, "exports/"+two["id"].(string), "", "", 200)["state"] != "completed" {
		t.Fatal("chapter join")
	}
	wallet(9961)
	var joined film
	joinedID, e := primitive.ObjectIDFromHex(two["id"].(string))
	must(t, e)
	must(t, g.films.FindOne(ctx, bson.M{"tenant": a, "_id": joinedID}).Decode(&joined))
	joinedDir, e := s.filmDir(joined, false)
	must(t, e)
	must(t, verifyDuration(ctx, joinedDir+"/movie.mp4", 8))
	must(t, s.filmTick(ctx, time.Now().Add(8*24*time.Hour)))
	// A process exits after acquiring the lease without recording a response.
	r = Request{Kind: "plan", Series: seriesID, Script: "Night.", Max: 2, Mode: "balanced"}
	id = quote("crash", 200)["id"].(string)
	api(a, "generation/"+id+"/confirm", `{"credits":2}`, "", 200)
	oid, e := primitive.ObjectIDFromHex(id)
	must(t, e)
	_, e = g.change(ctx, a, oid, func(tx mongo.SessionContext, o *operation) error { return g.begin(tx, o, time.Now().UTC()) })
	must(t, e)
	must(t, restarted.generationTick(ctx, time.Now().UTC().Add(5*time.Minute)))
	if api(a, "generation/"+id, "", "", 200)["status"] != "review" {
		t.Fatal("resubmitted after crash")
	}
	api(b, "generation/"+id+"/reconcile", `{"tenantId":"`+a.Hex()+`","decision":"charged","evidence":"test receipt"}`, "", 200)
	wallet(9959)
	if os.Getenv("STUDIO_BROWSER_TEST") == "1" {
		d.ID = "STUDIO"
		d.Model = "flux-schnell"
		d.Daily = 1000
		d.Monthly = 1000
		d.Credits = 8
		api(b, routes, encode(d), "", 200)
	}
	index := api(a, "series", "", "", 200)
	if index["available"] != float64(9959) || len(index["takes"].([]any)) < 4 || len(index["series"].([]any)) == 0 || len(index["jobs"].([]any)) == 0 {
		t.Fatal("missing studio history")
	}
	foreign := api(b, "series", "", "", 200)
	if len(foreign["takes"].([]any)) != 0 || len(foreign["series"].([]any)) != 0 {
		t.Fatal("cross-tenant history")
	}
}
