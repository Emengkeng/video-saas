package production

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/gorilla/mux"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"go.mongodb.org/mongo-driver/mongo/writeconcern"
	"lastsaas/internal/middleware"
	"lastsaas/internal/models"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

type pick struct {
	Video string `json:"video"`
	Voice string `json:"voice,omitempty"`
	Sync  string `json:"sync,omitempty"`
}
type chapter struct {
	Board string `json:"board"`
	Shots []pick `json:"shots"`
}
type exportRequest struct {
	Title           string    `json:"title"`
	Episode         int       `json:"episode"`
	Chapters        []chapter `json:"chapters"`
	RightsConfirmed bool      `json:"rightsConfirmed"`
	Commercial      bool      `json:"commercial"`
}
type segment struct {
	Board         string
	Index         int
	Seconds       int
	Pick          pick
	Speaker, Line string
}
type film struct {
	ID          primitive.ObjectID `json:"id" bson:"_id"`
	Tenant      primitive.ObjectID `json:"-"`
	Actor       primitive.ObjectID `json:"-"`
	Key         string             `json:"-"`
	Hash        string             `json:"revision"`
	Environment string             `json:"environment"`
	Request     exportRequest      `json:"request"`
	Series      primitive.ObjectID `json:"series"`
	Seconds     int                `json:"seconds"`
	Segments    []segment          `json:"-"`
	Count       int                `json:"count"`
	Done        int                `json:"done"`
	State       string             `json:"state"`
	Error       string             `json:"error,omitempty"`
	Due         time.Time          `json:"-"`
	Lease       primitive.ObjectID `json:"-"`
	Created     time.Time          `json:"created"`
	Expires     time.Time          `json:"expires"`
	RightsUntil time.Time          `json:"rightsUntil"`
	Reserved    int64              `json:"reservedBytes"`
}

func (g *generation) openExports(ctx context.Context) error {
	const name = "studioExports"
	schema := bson.M{"$jsonSchema": bson.M{"bsonType": "object", "required": bson.A{"environment", "actor", "tenant", "key", "hash", "request", "state", "reserved", "due", "expires", "segments", "done", "count"}, "properties": bson.M{
		"state":  bson.M{"enum": bson.A{"queued", "rendering", "completed", "failed", "deleting", "deleted"}},
		"tenant": bson.M{"bsonType": "objectId"}, "count": bson.M{"minimum": 1, "maximum": 900}, "seconds": bson.M{"minimum": 4, "maximum": 3600}, "reserved": bson.M{"minimum": 0},
	}}}
	err := g.db.CreateCollection(ctx, name, options.CreateCollection().SetValidator(schema))
	if err != nil {
		var cmd mongo.CommandError
		if !errors.As(err, &cmd) || cmd.Code != 48 {
			return err
		}
		if err = g.db.RunCommand(ctx, bson.D{{Key: "collMod", Value: name}, {Key: "validator", Value: schema}}).Err(); err != nil {
			return err
		}
	}
	g.films = g.db.Collection(name, options.Collection().SetWriteConcern(writeconcern.Majority()))
	_, err = g.films.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{Keys: bson.D{{Key: "environment", Value: 1}, {Key: "tenant", Value: 1}, {Key: "key", Value: 1}}, Options: options.Index().SetUnique(true)},
		{Keys: bson.D{{Key: "environment", Value: 1}, {Key: "state", Value: 1}, {Key: "due", Value: 1}}},
		{Keys: bson.D{{Key: "environment", Value: 1}, {Key: "expires", Value: 1}}},
	})
	g.quota = 10 << 30
	if v := os.Getenv("STUDIO_EXPORT_BYTES"); v != "" {
		n, e := strconv.ParseInt(v, 10, 64)
		if e != nil || n < 1 {
			return rejected
		}
		g.quota = n
	}
	return err
}
func (s *Service) exportRoutes(router *mux.Router, auth *middleware.AuthMiddleware, tenant *middleware.TenantMiddleware) {
	r := router.PathPrefix("/exports").Subrouter()
	r.Use(auth.RequireAuth, tenant.RequireTenant)
	r.HandleFunc("", s.exports).Methods("GET", "POST")
	r.HandleFunc("/{id}", s.exports).Methods("GET", "DELETE")
	r.HandleFunc("/{id}/{asset:movie|captions}", s.exports).Methods("GET")
	r.HandleFunc("/{id}/{asset:retry}", s.exports).Methods("POST")
}
func (s *Service) exports(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	ctx := r.Context()
	t, tok := middleware.GetTenantFromContext(ctx)
	u, uok := middleware.GetUserFromContext(ctx)
	m, mok := middleware.GetMembershipFromContext(ctx)
	_, api := middleware.GetAPIKeyFromContext(ctx)
	if !tok || !uok || !mok || api || m.TenantID != t.ID || m.UserID != u.ID || m.Role != models.RoleOwner || middleware.GetImpersonatedBy(ctx) != "" {
		http.Error(w, "owner required", 403)
		return
	}
	g := s.gen
	v := mux.Vars(r)
	asset := v["asset"]
	f := bson.M{"tenant": t.ID, "environment": g.env}
	var filmJob film
	var err error
	if v["id"] == "" {
		if r.Method == "GET" {
			f["state"] = bson.M{"$ne": "deleted"}
			cur, e := g.films.Find(ctx, f, options.Find().SetProjection(bson.M{"segments": 0, "request.chapters": 0}).SetSort(bson.D{{Key: "_id", Value: -1}}).SetLimit(200))
			rows := []film{}
			if e != nil || cur.All(ctx, &rows) != nil {
				http.Error(w, "exports unavailable", 503)
				return
			}
			respond(w, 200, rows)
			return
		}
		if os.Getenv("STUDIO_EXPORTS_PAUSED") == "true" {
			http.Error(w, "new exports paused", 503)
			return
		}
		var in exportRequest
		if !readBody(w, r, &in) {
			http.Error(w, "invalid edit", 400)
			return
		}
		filmJob, err = s.queueFilm(ctx, t.ID, u.ID, r.Header.Get("Idempotency-Key"), in)
	} else {
		id, _ := primitive.ObjectIDFromHex(v["id"])
		f["_id"] = id
		switch {
		case r.Method == "DELETE" || asset == "retry":
			f["state"] = bson.M{"$in": bson.A{"failed", "completed"}}
			state := "deleting"
			if asset == "retry" {
				state = "queued"
				f["state"] = "failed"
				f["expires"] = bson.M{"$gt": time.Now()}
			}
			err = g.films.FindOneAndUpdate(ctx, f, bson.M{"$set": bson.M{"state": state, "due": time.Now(), "error": ""}}, options.FindOneAndUpdate().SetReturnDocument(options.After)).Decode(&filmJob)
		default:
			err = g.films.FindOne(ctx, f).Decode(&filmJob)
			if err == nil && asset != "" {
				if filmJob.State != "completed" || time.Now().After(filmJob.Expires) || filmJob.Request.Commercial && time.Now().After(filmJob.RightsUntil) {
					http.Error(w, "unavailable or rights expired", 409)
					return
				}
				dir, e := s.filmDir(filmJob, false)
				name := "movie.mp4"
				mime := "video/mp4"
				if asset == "captions" {
					name = "captions.srt"
					mime = "application/x-subrip"
				}
				if e != nil {
					http.NotFound(w, r)
					return
				}
				file, e := regular(dir + "/" + name)
				if e != nil {
					http.NotFound(w, r)
					return
				}
				defer file.Close()
				w.Header().Set("Content-Type", mime)
				w.Header().Set("Content-Disposition", "attachment; filename="+name)
				_ = http.NewResponseController(w).SetWriteDeadline(time.Now().Add(30 * time.Minute))
				http.ServeContent(w, r, name, filmJob.Created, file)
				return
			}
		}
	}
	switch {
	case err == nil:
		respond(w, 200, filmJob)
	case errors.Is(err, mongo.ErrNoDocuments):
		http.NotFound(w, r)
	case errors.Is(err, rejected):
		http.Error(w, "check chapter order, rights and selected takes", 400)
	case errors.Is(err, conflict) || mongo.IsDuplicateKeyError(err):
		http.Error(w, "check edit revision, take status or rights", 409)
	case errors.Is(err, noFunds):
		http.Error(w, "export storage quota exceeded", 507)
	default:
		http.Error(w, "export unavailable", 503)
	}
}
func (s *Service) queueFilm(ctx context.Context, t, user primitive.ObjectID, key string, in exportRequest) (film, error) {
	var out film
	g := s.gen
	if !keyPattern.MatchString(key) || !in.RightsConfirmed || strings.TrimSpace(in.Title) == "" || len(in.Title) > 200 || in.Episode < 1 || in.Episode > 10000 || len(in.Chapters) < 1 || len(in.Chapters) > 75 {
		return out, rejected
	}
	raw, _ := json.Marshal(in)
	hash := digest(raw)
	f := bson.M{"tenant": t, "key": key, "environment": g.env}
	find := func() (film, error) {
		var prev film
		err := g.films.FindOne(ctx, f).Decode(&prev)
		if err == nil && prev.Hash != hash {
			return prev, conflict
		}
		return prev, err
	}
	if prev, err := find(); !errors.Is(err, mongo.ErrNoDocuments) {
		return prev, err
	}
	now := time.Now().UTC()
	out = film{ID: primitive.NewObjectID(), Environment: g.env, Key: key, Hash: hash, Tenant: t, Actor: user, Request: in, Created: now, Expires: now.Add(7 * 24 * time.Hour), State: "queued", Due: now}
	seen := map[primitive.ObjectID]bool{}
	for _, ch := range in.Chapters {
		var j Job
		filter := scoped(t, ch.Board)
		filter["approved"] = true
		filter["mode"] = "storyboard"
		filter["status"] = "completed"
		if err := s.jobs.FindOne(ctx, filter).Decode(&j); err != nil {
			return out, err
		}
		if j.Board == nil || j.Story == nil || len(ch.Shots) != len(j.Board.Shots) || len(ch.Shots) == 0 || seen[j.ID] {
			return out, rejected
		}
		seen[j.ID] = true
		if out.Series.IsZero() {
			out.Series = j.Story.Series.ID
		}
		if out.Series != j.Story.Series.ID {
			return out, conflict
		}
		for i, sh := range j.Board.Shots {
			out.Seconds += sh.Seconds
			if out.Seconds > 3600 {
				return out, rejected
			}
			p := ch.Shots[i]
			if (sh.Speaker == "") != (p.Voice == "") || p.Video == "" || p.Sync != "" && p.Voice == "" {
				return out, rejected
			}
			for _, ref := range []struct{ id, kind string }{{p.Video, "video"}, {p.Voice, "voice"}, {p.Sync, "lipsync"}} {
				if ref.id == "" {
					continue
				}
				op, err := s.source(ctx, t, ref.id, ch.Board, i, ref.kind, in.Commercial)
				if err != nil {
					return out, err
				}
				if ref.kind == "lipsync" && (op.Request.Audio != p.Voice || op.Request.Video != p.Video) {
					return out, conflict
				}
				if in.Commercial && (out.RightsUntil.IsZero() || op.Selected.ValidUntil.Before(out.RightsUntil)) {
					out.RightsUntil = op.Selected.ValidUntil
				}
			}
			speaker := sh.Speaker
			for _, actor := range j.Story.Series.Cast {
				if actor.ID == speaker {
					speaker = actor.label()
					break
				}
			}
			out.Segments = append(out.Segments, segment{ch.Board, i, sh.Seconds, p, speaker, sh.Line})
		}
	}
	out.Count = len(out.Segments)
	out.Reserved = int64(out.Seconds)*2_000_000 + 4_000_000
	if out.Reserved > g.quota {
		return out, noFunds
	}
	session, err := g.db.Client().StartSession()
	if err != nil {
		return out, err
	}
	defer session.EndSession(ctx)
	_, err = session.WithTransaction(ctx, func(tx mongo.SessionContext) (any, error) {
		res, err := g.db.Collection("tenants").UpdateOne(tx, bson.M{"_id": t, "$or": bson.A{bson.M{"exportBytes": bson.M{"$exists": false}}, bson.M{"exportBytes": bson.M{"$lte": g.quota - out.Reserved}}}}, bson.M{"$inc": bson.M{"exportBytes": out.Reserved}})
		if err != nil {
			return nil, err
		}
		if res.MatchedCount == 0 {
			return nil, noFunds
		}
		return g.films.InsertOne(tx, out)
	})
	if mongo.IsDuplicateKeyError(err) {
		return find()
	}
	return out, err
}
