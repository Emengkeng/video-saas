//go:build integration

package production

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/mux"
	"github.com/redis/go-redis/v9"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"lastsaas/internal/auth"
	"lastsaas/internal/db"
	"lastsaas/internal/middleware"
)

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func TestProductionLifecycle(t *testing.T) {
	t.Setenv("GENERATION_MODE", "simulate")
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	host := "127.0.0.1:" + os.Getenv("TEST_MONGO_PORT")
	client, err := mongo.Connect(ctx, options.Client().ApplyURI("mongodb://"+host+"/?directConnection=true").SetServerSelectionTimeout(10*time.Second))
	must(t, err)
	defer client.Disconnect(context.Background())
	conf := bson.M{"_id": "test", "members": bson.A{bson.M{"_id": 0, "host": host}}}
	must(t, client.Database("admin").RunCommand(ctx, bson.D{{Key: "replSetInitiate", Value: conf}}).Err())
	for {
		var hello struct {
			Primary bool `bson:"isWritablePrimary"`
		}
		must(t, client.Database("admin").RunCommand(ctx, bson.D{{Key: "hello", Value: 1}}).Decode(&hello))
		if hello.Primary {
			break
		}
		time.Sleep(100 * time.Millisecond)
	}
	database := &db.MongoDB{Client: client, Database: client.Database("productions_test_" + primitive.NewObjectID().Hex())}
	address := "127.0.0.1:" + os.Getenv("TEST_REDIS_PORT")
	rdb := redis.NewClient(&redis.Options{Addr: address})
	defer rdb.Close()
	root := t.TempDir()
	service, err := Open(ctx, database.Database, rdb, root)
	must(t, err)
	if _, err = service.jobs.InsertOne(ctx, bson.M{"status": "bogus"}); err == nil {
		t.Fatal("schema missing")
	}
	jwt := auth.NewJWTService(strings.Repeat("x", 40), strings.Repeat("y", 40), 30, 1)
	user, a, b := primitive.NewObjectID(), primitive.NewObjectID(), primitive.NewObjectID()
	token, err := jwt.GenerateAccessToken(user.Hex(), "test@example.invalid", "test")
	must(t, err)
	_, err = database.Users().InsertOne(ctx, bson.M{"_id": user, "isActive": true})
	must(t, err)
	for _, tenant := range []primitive.ObjectID{a, b} {
		_, err = database.Tenants().InsertOne(ctx, bson.M{"_id": tenant, "isActive": true})
		must(t, err)
		_, err = database.TenantMemberships().InsertOne(ctx, bson.M{"tenantId": tenant, "userId": user, "role": "owner"})
		must(t, err)
	}
	router := mux.NewRouter()
	service.Routes(router.PathPrefix("/api").Subrouter(), middleware.NewAuthMiddleware(jwt, database), middleware.NewTenantMiddleware(database))
	request := func(tenant primitive.ObjectID, path, key, rev string, want int) *httptest.ResponseRecorder {
		t.Helper()
		method := "GET"
		if key != "" {
			method = "POST"
		}
		req := httptest.NewRequest(method, "/api/productions"+path, strings.NewReader(fmt.Sprintf(`{"revision":%q}`, rev)))
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("X-Tenant-ID", tenant.Hex())
		req.Header.Set("Idempotency-Key", key)
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		if w.Code != want {
			t.Fatalf("%s %s got %d want %d: %.150s", method, path, w.Code, want, w.Body.String())
		}
		return w
	}
	plain := httptest.NewRecorder()
	router.ServeHTTP(plain, httptest.NewRequest("POST", "/api/productions", nil))
	if plain.Code != 401 {
		t.Fatal("anonymous request accepted")
	}
	src := t.TempDir()
	must(t, exec.Command("ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=red:s=160x90:r=24:d=1", "-c:v", "libx264", filepath.Join(src, "0.mp4")).Run())
	must(t, os.WriteFile(filepath.Join(src, "shots.json"), []byte(`[{"clip":0,"camera":2,"dialogue":false}]`), 0600))
	rev, err := Approve(root, a, src, "directed", 1)
	must(t, err)
	request(a, "", "bad", "../escape", 400)
	request(b, "", "same", rev, 404)
	request(a, "", "same", strings.Repeat("0", 64), 404)
	res := request(a, "", "same", rev, 202)
	loc := strings.TrimPrefix(res.Header().Get("Location"), "/api/productions")
	if loc == "" || !bytes.Contains(res.Body.Bytes(), []byte("queued")) {
		t.Fatal("missing location or state")
	}
	if request(a, "", "same", rev, 202).Header().Get("Location") != res.Header().Get("Location") {
		t.Fatal("duplicate")
	}
	request(a, "", "same", strings.Repeat("a", 64), 409)
	request(b, loc, "", "", 404)
	request(a, loc+"/output", "", "", 409)
	// Restart after the database write and before publication.
	service, err = Open(ctx, database.Database, rdb, root)
	must(t, err)
	now := time.Now()
	step := func() {
		now = now.Add(2 * time.Second)
		if err := service.tick(ctx, now); err != nil && err != mongo.ErrNoDocuments {
			t.Fatal(err)
		}
	}
	step()
	if rdb.XLen(ctx, "video:v1:plan").Val() != 1 {
		t.Fatal("outbox not published")
	}
	if !strings.Contains(request(a, loc, "", "", 200).Body.String(), "running") {
		t.Fatal("not running")
	}
	// Remove just the test job's keys and dedicated stream before starting consumers.
	base := "video:v1:" + a.Hex() + ":" + strings.TrimPrefix(loc, "/")
	must(t, rdb.Del(ctx, "video:v1:plan", base+":mode", base+":plan:request", base+":plan:entry").Err())
	step()
	if rdb.XLen(ctx, "video:v1:plan").Val() != 1 {
		t.Fatal("no redelivery")
	}
	// A stream can also be recreated while request keys survive.
	must(t, rdb.Del(ctx, "video:v1:plan").Err())
	must(t, rdb.XGroupCreateMkStream(ctx, "video:v1:plan", "vimax-v1", "0").Err())
	step()
	if rdb.XLen(ctx, "video:v1:plan").Val() != 1 {
		t.Fatal("lost stream entry was not restored")
	}
	for _, stage := range []string{"plan", "dialogue", "cut", "assemble", "storyboard"} {
		cmd := exec.CommandContext(ctx, "node", "../../../../../services/toonflow/worker.ts", stage)
		cmd.Env = append(os.Environ(), "REDIS_URL=redis://"+address, "MEDIA_ROOT="+root)
		cmd.Stderr = os.Stderr
		must(t, cmd.Start())
		defer func() { cmd.Process.Kill(); cmd.Wait() }()
	}
	await := func(tenant primitive.ObjectID, url, status string) Job {
		t.Helper()
		for range 120 {
			step()
			var j Job
			must(t, json.Unmarshal(request(tenant, url, "", "", 200).Body.Bytes(), &j))
			if j.Status == status {
				return j
			}
			if j.Status == "failed" {
				t.Fatal("unexpected failure", j.Stage)
			}
			time.Sleep(100 * time.Millisecond)
		}
		t.Fatal("state timeout")
		return Job{}
	}
	j := await(a, loc, "completed")
	if strings.Join(j.Completed, ",") != "plan,dialogue,cut" {
		t.Fatal(j.Completed)
	}
	if !bytes.Contains(request(a, loc+"/output", "", "", 200).Body.Bytes(), []byte("ftyp")) {
		t.Fatal("no movie")
	}
	request(b, loc+"/output", "", "", 404)
	// Duplicate completion must not advance the stage or start another render.
	must(t, rdb.XAdd(ctx, &redis.XAddArgs{Stream: "video:v1:results", Values: map[string]any{"tenant": a.Hex(), "job": j.ID.Hex(), "stage": "cut", "status": "done"}}).Err())
	step()
	if rdb.XLen(ctx, "video:v1:cut").Val() != 1 {
		t.Fatal("duplicate cut")
	}
	revB, err := Approve(root, b, src, "assembly", 1)
	must(t, err)
	locB := strings.TrimPrefix(request(b, "", "same", revB, 202).Header().Get("Location"), "/api/productions")
	await(b, locB, "completed")
	// Corrupt content after approval. The relay must verify the digest before dispatch.
	changed := strings.TrimPrefix(request(b, "", "changed", revB, 202).Header().Get("Location"), "/api/productions")
	must(t, os.WriteFile(filepath.Join(root, "approved", b.Hex(), revB, "0.mp4"), []byte("changed"), 0600))
	await(b, changed, "failed")
	bad := strings.TrimPrefix(request(b, "", "missing", revB, 202).Header().Get("Location"), "/api/productions")
	must(t, os.Remove(filepath.Join(root, "approved", b.Hex(), revB, "0.mp4")))
	await(b, bad, "failed")
	// P03: exercise the same auth, Mongo outbox and actual storyboard consumer.
	t.Setenv("OPENAI_PLANNING_TENANT", "")
	studio := func(tenant primitive.ObjectID, path, body, key string, status int) map[string]any {
		t.Helper()
		method := "POST"
		if body == "" {
			method = "GET"
		}
		req := httptest.NewRequest(method, "/api/"+path, strings.NewReader(body))
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("X-Tenant-ID", tenant.Hex())
		req.Header.Set("Idempotency-Key", key)
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		if w.Code != status {
			t.Fatalf("%s: want %d, got %d %.200s", path, status, w.Code, w.Body.String())
		}
		if status >= 400 {
			return nil
		}
		var result map[string]any
		must(t, json.Unmarshal(w.Body.Bytes(), &result))
		return result
	}
	seriesJSON := `{"approved":true,"title":"Rain","cast":[{"id":"lea","description":"red coat","voice":"voice1"}],"settings":[{"id":"cafe","description":"corner cafe"}]}`
	studio(a, "series", strings.Replace(seriesJSON, "true", "false", 1), "", 400)
	rev1 := studio(a, "series", seriesJSON, "", 201)["id"].(string)
	studio(b, "series/"+rev1, "", "", 404)
	profile := strings.Replace(seriesJSON, `"cast":[`, `"notes":"Rain","cast":[{"id":"guests","role":"crowd","description":"wedding guests"},`, 1)
	profile = strings.Replace(profile, `"id":"lea"`, `"id":"lea","role":"main","look":{"age":"adult","hair":"bob","skin":"sand","color":"black","outfit":"sky","glasses":false}`, 1)
	castID := studio(a, "series", profile, "", 201)["id"].(string)
	stored := studio(a, "series/"+castID, "", "", 200)
	if stored["notes"] != "Rain" || stored["bibleVersion"] != float64(2) {
		t.Fatal("lost story notes")
	}
	studio(b, "series/"+castID, "", "", 404)
	studio(a, "series", strings.Replace(profile, "adult", "invalid", 1), "", 400)
	studio(a, "series", strings.Replace(profile, "crowd", "invalid", 1), "", 400)
	input := `{"name":"Fern","rights":"licensed","reference":"license-42","consent":true,"look":{"age":"adult","hair":"bob","skin":"sand","color":"black","outfit":"sky","glasses":false}}`
	studio(a, "series/actors", strings.Replace(input, "true", "false", 1), "", 400)
	studio(a, "series/actors", strings.Replace(input, "license-42", "", 1), "", 400)
	actor := studio(a, "series/actors", input, "", 201)["id"].(string)
	if len(studio(b, "series/actors", "", "", 200)["actors"].([]any)) != 0 || len(studio(a, "series/actors", "", "", 200)["actors"].([]any)) != 1 {
		t.Fatal("actors not scoped")
	}
	linked := strings.Replace(profile, `"id":"lea"`, `"actor":"`+actor+`","id":"different-role"`, 1)
	studio(b, "series", linked, "", 400)
	studio(a, "series", strings.Replace(linked, "bob", "bun", 1), "", 400)
	linkedID := studio(a, "series", linked, "", 201)["id"].(string)
	if studio(a, "series/"+linkedID, "", "", 200)["cast"].([]any)[1].(map[string]any)["actor"] != actor {
		t.Fatal("lost actor link")
	}
	route := "series/" + rev1 + "/storyboards"
	live := `{"provider":"openai","script":"Lea turns."}`
	studio(a, route, live, "live", 403)
	draft := `{"provider":"manual","script":"Lea turns.","shots":[{"setting":"cafe","cast":["lea"],"speaker":"lea","line":"Wait.","action":"Turns.","framing":"wide","seconds":4}]}`
	draft = strings.Replace(draft, `"setting":`, `"day":4,"events":[{"person":"lea","kind":"learn","fact":"A letter"}],"setting":`, 1)
	studio(a, route, strings.Replace(draft, `"person":"lea"`, `"person":"absent"`, 1), "bad-event", 400)
	studio(a, route, strings.Replace(draft, "cafe", "other", 1), "bad-ref", 400)
	studio(b, route, draft, "first", 404)
	first := studio(a, route, draft, "first", 202)["id"].(string)
	if studio(a, route, draft, "first", 202)["id"] != first {
		t.Fatal("plan duplicated")
	}
	studio(a, route, strings.Replace(draft, "wide", "tight", 1), "first", 409)
	studio(a, "productions/"+first+"/approve", "{}", "", 404)
	old := await(a, "/"+first, "completed")
	if old.Board == nil || old.Board.Shots[0].Day != 4 || len(old.Board.Shots[0].Events) != 1 || old.Board.Seconds != 4 || old.Board.Shots[0].Revision != rev1 || old.Story.Series.Cast[0].Voice != "voice1" {
		t.Fatalf("invalid board: %+v", old)
	}
	studio(b, "productions/"+first+"/approve", "{}", "", 404)
	studio(a, "productions/"+first+"/approve", "{}", "", 200)
	revised := strings.Replace(seriesJSON, "red coat", "blue coat", 1)
	rev2 := studio(a, "series", `{"parent":"`+rev1+`",`+revised[1:], "", 201)["id"].(string)
	studio(b, "series", `{"parent":"`+rev1+`",`+revised[1:], "", 404)
	revisedDraft := `{"parent":"` + first + `",` + strings.Replace(draft, "wide", "tight", 1)[1:]
	second := studio(a, "series/"+rev2+"/storyboards", revisedDraft, "second", 202)["id"].(string)
	changedBoard := await(a, "/"+second, "completed")
	if changedBoard.Board.Shots[0].Framing != "tight" || changedBoard.Approved || changedBoard.Story.Series.Cast[0].Description != "blue coat" {
		t.Fatal("edits lost")
	}
	retained := await(a, "/"+first, "completed")
	if !retained.Approved || retained.Story.Series.Cast[0].Description != "red coat" || retained.Board.Shots[0].Framing != "wide" {
		t.Fatal("previous board mutated")
	}

	// The second chapter goes through the real storyboard queue and stays unapproved.
	silent := `{"provider":"manual","script":"Lea returns.","shots":[{"day":5,"events":[{"person":"lea","kind":"use","fact":"A letter"}],"setting":"cafe","cast":["lea"],"action":"Lea opens the letter.","framing":"tight","seconds":4}]}`
	nextID := studio(a, route, silent, "next-chapter", 202)["id"].(string)
	next := await(a, "/"+nextID, "completed")
	if next.Approved || next.Story.Series.ID.Hex() != rev1 || next.Board.Shots[0].Day != 5 || next.Story.Series.Cast[0].Description != "red coat" {
		t.Fatal("chapter drift")
	}
	testGeneration(t, service, a, b, first, rev1, nextID, studio)
	if os.Getenv("STUDIO_BROWSER_TEST") == "1" {
		service.gen.engine = simulator{}
		server := httptest.NewServer(router)
		defer server.Close()
		runCtx, stop := context.WithCancel(ctx)
		done := make(chan struct{})
		go func() { defer close(done); service.Run(runCtx) }()
		cmd := exec.CommandContext(ctx, "npx", "--no-install", "playwright", "test", "e2e/studio-flow.spec.ts", "--workers=1", "--retries=0")
		cmd.Dir = "../../../frontend"
		cmd.Env = append(os.Environ(), "CI=1", "VITE_API_URL="+server.URL, "TEST_STUDIO_TOKEN="+token, "TEST_STUDIO_TENANT="+a.Hex(), "TEST_STUDIO_BOARD="+first)
		output, runErr := cmd.CombinedOutput()
		stop()
		<-done
		if runErr != nil {
			t.Fatalf("browser test %v: %s", runErr, output)
		}
		t.Log("Studio browser simulation passed")
	}
	_, err = database.TenantMemberships().DeleteOne(ctx, bson.M{"tenantId": a, "userId": user})
	must(t, err)
	request(a, loc+"/output", "", "", 403)
	request(a, loc, "", "", 403)
}
