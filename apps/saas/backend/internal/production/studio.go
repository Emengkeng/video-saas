package production

import (
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo/options"
	"lastsaas/internal/middleware"
	"lastsaas/internal/models"
	"net/http"
	"sort"
	"time"
)

// Return summaries only. Scripts, media, account mappings and provider traces
// never belong in the workspace index.
func (s *Service) studio(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	tenant, _ := middleware.GetTenantFromContext(ctx)
	m, _ := middleware.GetMembershipFromContext(ctx)
	filter := bson.M{"tenantId": tenant.ID}
	opts := func(fields bson.M) *options.FindOptions {
		return options.Find().SetProjection(fields).SetLimit(200).SetSort(bson.D{{Key: "_id", Value: -1}})
	}
	fail := func() { http.Error(w, "studio unavailable", 503) }
	series := []bson.M{}
	cursor, err := s.series.Find(ctx, filter, opts(bson.M{"title": 1, "created": 1}))
	if err != nil || cursor.All(ctx, &series) != nil {
		fail()
		return
	}
	jobs := []bson.M{}
	cursor, err = s.jobs.Find(ctx, filter, opts(bson.M{"story.series.title": 1, "story.series._id": 1, "updated": 1, "mode": 1, "status": 1, "approved": 1, "board.seconds": 1}))
	if err != nil || cursor.All(ctx, &jobs) != nil {
		fail()
		return
	}
	data := bson.M{"series": series, "jobs": jobs, "environment": "off", "takes": []bson.M{}}
	if s.gen != nil && m.Role == models.RoleOwner && middleware.GetImpersonatedBy(ctx) == "" {
		g := s.gen
		var wallet struct {
			Simulation *int64 `bson:"simulationCredits"`
			Purchased  int64  `bson:"purchasedCredits"`
		}
		if g.db.Collection("tenants").FindOne(ctx, bson.M{"_id": tenant.ID}).Decode(&wallet) != nil {
			fail()
			return
		}
		// Share logical voice aliases only. Account voice mappings stay private.
		var routes []deployment
		voices, err := g.providers.Find(ctx, bson.M{"environment": g.env, "enabled": true}, options.Find().SetLimit(200))
		if err != nil || voices.All(ctx, &routes) != nil {
			fail()
			return
		}
		aliases := []string{}
		seen := map[string]bool{}
		now := time.Now()
		for _, route := range routes {
			if catalog[route.Model].Kind != "voice" {
				continue
			}
			for alias := range route.Voices {
				if !seen[alias] && eligible(route, Request{Kind: "voice", Commercial: true}, payload{Voice: alias}, now) {
					seen[alias] = true
					aliases = append(aliases, alias)
				}
			}
		}
		sort.Strings(aliases)
		data["voices"] = aliases
		data["environment"] = g.env
		data["available"] = wallet.Purchased
		if g.env == "simulate" {
			data["available"] = int64(10000)
			if wallet.Simulation != nil {
				data["available"] = *wallet.Simulation
			}
		}
		takes := []bson.M{}
		f := bson.M{"tenant": tenant.ID, "environment": g.env, "state": bson.M{"$ne": "quoted"}}
		if board := r.URL.Query().Get("board"); board != "" {
			f["request.board"] = board
		} else if seriesID := r.URL.Query().Get("series"); seriesID != "" {
			f["request.series"] = seriesID
		}
		cursor, err = g.ops.Find(ctx, f, opts(bson.M{"state": 1, "request.video": 1, "request.audio": 1, "request.kind": 1, "request.shot": 1, "request.board": 1, "request.series": 1, "charged": 1, "released": 1, "ceiling": 1, "selected.model": 1, "output": 1, "started": 1}).SetLimit(1000))
		if err != nil || cursor.All(ctx, &takes) != nil {
			fail()
			return
		}
		data["takes"] = takes
	}
	respond(w, 200, data)
}
