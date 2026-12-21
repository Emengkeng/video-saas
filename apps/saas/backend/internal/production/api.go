package production

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"regexp"
	"time"

	"lastsaas/internal/db"
	"lastsaas/internal/middleware"

	"github.com/gorilla/mux"
	"github.com/redis/go-redis/v9"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

var keyPattern = regexp.MustCompile("^[A-Za-z0-9_-]{1,128}$")

func (s *Service) Routes(router *mux.Router, auth *middleware.AuthMiddleware, tenant *middleware.TenantMiddleware) {
	if s.gen != nil {
		s.generationRoutes(router, auth, tenant)
		s.exportRoutes(router, auth, tenant)
	}
	series := router.PathPrefix("/series").Subrouter()
	series.Use(auth.RequireAuth, tenant.RequireTenant)
	series.HandleFunc("", s.serve).Methods("GET", "POST")
	series.HandleFunc("/{action:actors}", s.serve).Methods("GET", "POST")
	series.HandleFunc("/{series}", s.serve).Methods("GET")
	series.HandleFunc("/{series}/storyboards", s.serve).Methods("POST")
	api := router.PathPrefix("/productions").Subrouter()
	api.Use(auth.RequireAuth, tenant.RequireTenant)
	api.HandleFunc("", s.serve).Methods("POST")
	api.HandleFunc("/{id}", s.serve).Methods("GET")
	api.HandleFunc("/{id}/{action:approve}", s.serve).Methods("POST")
	api.HandleFunc("/{id}/{action:output}", s.serve).Methods("GET")
}

// Start is opt-in so existing LastSaaS deployments never pick up a test queue.
func Start(database *db.MongoDB, router *mux.Router, auth *middleware.AuthMiddleware, tenant *middleware.TenantMiddleware) (func(), error) {
	if os.Getenv("PRODUCTIONS_ENABLED") != "true" {
		return func() {}, nil
	}
	cfg, err := redis.ParseURL(os.Getenv("REDIS_URL"))
	if err != nil {
		return nil, err
	}
	client := redis.NewClient(cfg)
	initCtx, stop := context.WithTimeout(context.Background(), 30*time.Second)
	defer stop()
	s, err := Open(initCtx, database.Database, client, os.Getenv("MEDIA_ROOT"))
	if err != nil {
		client.Close()
		return nil, err
	}
	s.Routes(router, auth, tenant)
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan struct{})
	go func() { defer close(done); s.Run(ctx) }()
	return func() { cancel(); <-done; client.Close() }, nil
}

func (s *Service) serve(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	ctx := r.Context()
	tenant, tok := middleware.GetTenantFromContext(ctx)
	user, uok := middleware.GetUserFromContext(ctx)
	membership, mok := middleware.GetMembershipFromContext(ctx)
	_, apiKey := middleware.GetAPIKeyFromContext(ctx)
	if apiKey || !tok || !uok || !mok || membership.TenantID != tenant.ID || membership.UserID != user.ID {
		http.Error(w, "membership required", 403)
		return
	}
	if mux.Vars(r)["action"] == "actors" {
		s.actorLibrary(w, r, tenant.ID, user.ID)
		return
	}
	if r.Method == "GET" && r.URL.Path == "/api/series" {
		s.studio(w, r)
		return
	}
	if mux.Vars(r)["action"] == "approve" || r.URL.Path == "/api/series" || mux.Vars(r)["series"] != "" {
		s.stories(w, r, tenant.ID, user.ID)
		return
	}
	var j Job
	status := http.StatusOK
	if r.Method == "POST" {
		key := r.Header.Get("Idempotency-Key")
		var input struct {
			Revision string `json:"revision"`
		}
		dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
		dec.DisallowUnknownFields()
		if !keyPattern.MatchString(key) || dec.Decode(&input) != nil || dec.Decode(new(any)) != io.EOF || !revisionID.MatchString(input.Revision) {
			http.Error(w, "invalid revision or Idempotency-Key", 400)
			return
		}
		filter := bson.M{"tenantId": tenant.ID, "key": key}
		err := s.jobs.FindOne(ctx, filter).Decode(&j)
		if errors.Is(err, mongo.ErrNoDocuments) {
			m, _, check := loadRevision(s.root, tenant.ID, input.Revision)
			if check != nil {
				http.Error(w, "approved revision unavailable", 404)
				return
			}
			now := time.Now().UTC()
			stage := "assemble"
			if m.Mode == "directed" {
				stage = "plan"
			}
			j = Job{ID: primitive.NewObjectID(), Tenant: tenant.ID, User: user.ID, Key: key, Revision: input.Revision,
				Mode: m.Mode, Clips: m.Clips, Stage: stage, Status: "queued", Completed: []string{}, Created: now, Updated: now, Due: &now}
			// One majority-acknowledged insert commits both job and embedded outbox.
			_, err = s.jobs.InsertOne(ctx, j)
			if mongo.IsDuplicateKeyError(err) {
				err = s.jobs.FindOne(ctx, filter).Decode(&j)
			}
		}
		if err != nil {
			http.Error(w, "production storage unavailable", 503)
			return
		}
		if j.Revision != input.Revision {
			http.Error(w, "idempotency conflict", 409)
			return
		}
		w.Header().Set("Location", "/api/productions/"+j.ID.Hex())
		status = http.StatusAccepted
	} else {
		id, err := primitive.ObjectIDFromHex(mux.Vars(r)["id"])
		if err != nil {
			http.NotFound(w, r)
			return
		}
		err = s.jobs.FindOne(ctx, bson.M{"_id": id, "tenantId": tenant.ID}).Decode(&j)
		if errors.Is(err, mongo.ErrNoDocuments) {
			http.NotFound(w, r)
			return
		}
		if err != nil {
			http.Error(w, "production storage unavailable", 503)
			return
		}
		if mux.Vars(r)["action"] == "output" {
			if j.Status != "completed" || j.Mode == "storyboard" {
				http.Error(w, "output unavailable", 409)
				return
			}
			f, err := s.output(j)
			if err != nil {
				http.NotFound(w, r)
				return
			}
			defer f.Close()
			// Extend the short API deadline only for authorized media responses.
			_ = http.NewResponseController(w).SetWriteDeadline(time.Now().Add(30 * time.Minute))
			w.Header().Set("Content-Type", "video/mp4")
			w.Header().Set("Content-Disposition", "attachment; filename=movie.mp4")
			http.ServeContent(w, r, "movie.mp4", j.Updated, f)
			return
		}
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(j)
}
