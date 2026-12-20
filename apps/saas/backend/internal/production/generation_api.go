package production

import (
	"errors"
	"github.com/gorilla/mux"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"lastsaas/internal/middleware"
	"lastsaas/internal/models"
	"net/http"
	"strings"
	"time"
)

func (s *Service) generationRoutes(router *mux.Router, auth *middleware.AuthMiddleware, tenant *middleware.TenantMiddleware) {
	r := router.PathPrefix("/generation").Subrouter()
	r.Use(auth.RequireAuth, tenant.RequireTenant)
	r.HandleFunc("/{action:routes}", s.generate).Methods("GET", "POST")
	r.HandleFunc("/{action:reviews}", s.generate).Methods("GET")
	r.HandleFunc("/{action:dialogue|reserve}", s.generate).Methods("POST")
	r.HandleFunc("/{action:quotes}", s.generate).Methods("POST")
	r.HandleFunc("/{id}", s.generate).Methods("GET")
	r.HandleFunc("/{id}/{action:output}", s.generate).Methods("GET")
	r.HandleFunc("/{id}/{action:confirm|reconcile}", s.generate).Methods("POST")
}
func (s *Service) generate(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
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
	action := mux.Vars(r)["action"]
	if (action == "routes" || action == "reviews" || action == "reconcile") && !t.IsRoot {
		http.Error(w, "root required", 403)
		return
	}
	id, _ := primitive.ObjectIDFromHex(mux.Vars(r)["id"])
	var o operation
	var err error
	switch action {
	case "routes", "reviews":
		if r.Method == "GET" {
			err = g.dashboard(w, r, action)
			if err == nil {
				return
			}
		} else {
			var d Route
			if !readBody(w, r, &d) || !d.valid() {
				err = rejected
				break
			}
			filter := g.deployFilter(d.ID)
			filter["model"] = d.Model
			var saved deployment
			err = g.providers.FindOneAndUpdate(ctx, filter, bson.M{"$set": bson.M{"environment": g.env, "revision": primitive.NewObjectID(), "model": d.Model, "id": d.ID, "enabled": d.Enabled, "credits": d.Credits, "micros": d.Micros, "daily": d.Daily, "monthly": d.Monthly, "quality": d.Quality, "priority": d.Priority, "limit": d.Limit, "voices": d.Voices, "commercial": d.Commercial, "license": d.License, "validUntil": d.ValidUntil}}, options.FindOneAndUpdate().SetUpsert(true).SetReturnDocument(options.After)).Decode(&saved)
			if err == nil {
				respond(w, 200, saved)
				return
			}
		}
	case "dialogue", "reserve":
		var response any
		response, err = s.dialogue(w, r, action, t.ID, u.ID)
		if err == nil {
			respond(w, 200, response)
			return
		}
	case "quotes":
		var in Request
		if !readBody(w, r, &in) {
			err = rejected
			break
		}
		o, err = g.quote(ctx, s, t.ID, u.ID, r.Header.Get("Idempotency-Key"), in)
	case "confirm":
		var in struct {
			Credits int64 `json:"credits"`
		}
		if !readBody(w, r, &in) {
			err = rejected
			break
		}
		o, err = g.confirm(ctx, t.ID, id, u.ID, in.Credits)
	case "reconcile":
		var in struct {
			Tenant             primitive.ObjectID `json:"tenantId"`
			Decision, Evidence string
		}
		if !readBody(w, r, &in) || strings.TrimSpace(in.Evidence) == "" || len(in.Evidence) > 1000 {
			err = rejected
			break
		}
		o, err = g.change(ctx, in.Tenant, id, func(tx mongo.SessionContext, o *operation) error {
			if o.State != "review" {
				return conflict
			}
			note := u.ID.Hex() + " " + in.Evidence
			switch in.Decision {
			case "unbilled":
				return g.finish(tx, o, false, false, note)
			case "charged":
				return g.finish(tx, o, true, false, note)
			case "poll":
				if o.Remote != "" {
					o.State = "polling"
					o.Due = time.Now().UTC()
					o.log("resume_poll", 0, note)
					return nil
				}
			}
			return rejected
		})
	default:
		err = g.ops.FindOne(ctx, g.filter(t.ID, id)).Decode(&o)
		if action == "output" && err == nil {
			f, e := s.result(o)
			if e != nil {
				http.NotFound(w, r)
				return
			}
			defer f.Close()
			w.Header().Set("Content-Disposition", "attachment; filename="+o.Output)
			http.ServeContent(w, r, o.Output, o.Started, f)
			return
		}
	}
	switch {
	case err == nil:
		respond(w, 200, o)
	case errors.Is(err, mongo.ErrNoDocuments):
		http.NotFound(w, r)
	case errors.Is(err, rejected):
		http.Error(w, rejected.Error(), 400)
	case errors.Is(err, noFunds):
		http.Error(w, noFunds.Error(), 402)
	case errors.Is(err, unavailable):
		http.Error(w, unavailable.Error(), 409)
	case errors.Is(err, conflict) || mongo.IsDuplicateKeyError(err):
		http.Error(w, conflict.Error(), 409)
	default:
		http.Error(w, "generation unavailable", 503)
	}
}
func (g *generation) dashboard(w http.ResponseWriter, r *http.Request, action string) error {
	ctx := r.Context()
	filter := bson.M{"environment": g.env}
	if action == "reviews" {
		filter["state"] = "review"
		cur, err := g.ops.Find(ctx, filter, options.Find().SetLimit(100).SetProjection(bson.M{"tenant": 1, "selected.id": 1, "started": 1, "remote": 1, "trace": 1}))
		if err != nil {
			return err
		}
		var rows []bson.M
		if err = cur.All(ctx, &rows); err != nil {
			return err
		}
		respond(w, 200, rows)
		return nil
	}
	cur, err := g.providers.Find(ctx, filter)
	if err != nil {
		return err
	}
	var rows []deployment
	if err = cur.All(ctx, &rows); err != nil {
		return err
	}
	var keys []string
	for _, d := range rows {
		for k := range g.windows(d, time.Now()) {
			keys = append(keys, k)
		}
	}
	usage := []bson.M{}
	if len(keys) > 0 {
		cur, err = g.budgets.Find(ctx, bson.M{"_id": bson.M{"$in": keys}})
		if err != nil {
			return err
		}
		if err = cur.All(ctx, &usage); err != nil {
			return err
		}
	}
	respond(w, 200, bson.M{"routes": rows, "usage": usage, "catalog": catalog, "environment": g.env})
	return nil
}
