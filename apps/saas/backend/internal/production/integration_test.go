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
	for _, stage := range []string{"plan", "dialogue", "cut", "assemble"} {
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
	_, err = database.TenantMemberships().DeleteOne(ctx, bson.M{"tenantId": a, "userId": user})
	must(t, err)
	request(a, loc+"/output", "", "", 403)
	request(a, loc, "", "", 403)
}
