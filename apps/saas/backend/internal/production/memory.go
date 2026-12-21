package production

import (
	"context"
	"errors"
	"net/http"
	"slices"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"go.mongodb.org/mongo-driver/mongo/writeconcern"
)

type handoff struct {
	Item string `json:"item" bson:"item"`
	From string `json:"from" bson:"from"`
}
type knowledge struct {
	Person string `json:"person" bson:"person"`
	Kind   string `json:"kind" bson:"kind"`
	Fact   string `json:"fact" bson:"fact"`
}

func (r SeriesInput) validEvents(sh Shot) bool {
	if sh.Day < 0 || sh.Day > 999999 || len(sh.Events) > 50 || len(sh.Transfers) > len(sh.Placements) {
		return false
	}
	present := map[string]bool{}
	for _, c := range r.Cast {
		present[c.ID] = c.Role != "crowd" && slices.Contains(sh.Cast, c.ID)
	}
	for _, e := range sh.Events {
		if !present[e.Person] || (e.Kind != "learn" && e.Kind != "use") || len(e.Fact) > 240 || strings.TrimSpace(e.Fact) == "" || strings.ContainsAny(e.Fact, "\n\r\x00") {
			return false
		}
	}
	props := map[string]bool{}
	for _, p := range r.Pieces {
		if p.Kind == "prop" {
			props[p.ID] = true
		}
	}
	seen := map[string]bool{}
	for _, change := range sh.Transfers {
		id := change.Item
		if _, ok := present[change.From]; change.From != "" && !ok {
			return false
		}
		if !props[id] || seen[id] || !slices.ContainsFunc(sh.Placements, func(p placement) bool { return p.Item == id }) {
			return false
		}
		seen[id] = true
	}
	return true
}

// Only the identifier and a frozen portrait travel with a role.
type ActorInput struct {
	Name      string      `json:"name" bson:"name"`
	Look      *appearance `json:"look" bson:"look"`
	Rights    string      `json:"rights" bson:"rights"`
	Reference string      `json:"reference,omitempty" bson:"reference,omitempty"`
	Consent   bool        `json:"consent" bson:"consent"`
}
type digitalActor struct {
	ID         primitive.ObjectID `json:"id" bson:"_id"`
	Tenant     primitive.ObjectID `json:"-" bson:"tenantId"`
	Author     primitive.ObjectID `json:"author" bson:"author"`
	Created    time.Time          `json:"created" bson:"created"`
	ActorInput `bson:",inline"`
}

func (a ActorInput) valid() bool {
	return a.Consent && a.Look != nil && (ref{Voice: "actor", Look: a.Look}).validProfile(true) && len(a.Name) <= 120 && strings.TrimSpace(a.Name) != "" && !strings.ContainsAny(a.Name+a.Reference, "\n\r\x00") && len(a.Reference) <= 240 && (a.Rights == "original" || a.Rights == "licensed" && strings.TrimSpace(a.Reference) != "")
}
func actorStore(ctx context.Context, d *mongo.Database) (*mongo.Collection, error) {
	const name = "digitalActors"
	oid := bson.M{"bsonType": "objectId"}
	schema := bson.M{"bsonType": "object", "required": bson.A{"_id", "tenantId", "author", "created", "name", "look", "rights", "consent"}, "additionalProperties": false, "properties": bson.M{"_id": oid, "tenantId": oid, "author": oid, "created": bson.M{"bsonType": "date"}, "name": bson.M{"bsonType": "string", "minLength": 1, "maxLength": 120}, "look": appearanceSchema(), "rights": bson.M{"enum": bson.A{"original", "licensed"}}, "reference": bson.M{"bsonType": "string", "maxLength": 240}, "consent": bson.M{"enum": bson.A{true}}}}
	validator := bson.M{"$jsonSchema": schema}
	err := d.CreateCollection(ctx, name, options.CreateCollection().SetValidator(validator))
	if err != nil {
		var cmd mongo.CommandError
		if !errors.As(err, &cmd) || cmd.Code != 48 {
			return nil, err
		}
		if err = d.RunCommand(ctx, bson.D{{Key: "collMod", Value: name}, {Key: "validator", Value: validator}}).Err(); err != nil {
			return nil, err
		}
	}
	c := d.Collection(name, options.Collection().SetWriteConcern(writeconcern.Majority()))
	_, err = c.Indexes().CreateOne(ctx, mongo.IndexModel{Keys: bson.D{{Key: "tenantId", Value: 1}, {Key: "_id", Value: -1}}})
	return c, err
}
func (s *Service) actorLibrary(w http.ResponseWriter, r *http.Request, tenant, user primitive.ObjectID) {
	ctx := r.Context()
	if r.Method == "POST" {
		var in ActorInput
		if !readBody(w, r, &in) || !in.valid() {
			http.Error(w, "check portrait and permission", 400)
			return
		}
		a := digitalActor{primitive.NewObjectID(), tenant, user, time.Now().UTC(), in}
		if _, err := s.actors.InsertOne(ctx, a); err != nil {
			http.Error(w, "actor unavailable", 503)
			return
		}
		respond(w, 201, a)
		return
	}
	filter := bson.M{"tenantId": tenant}
	if before := r.URL.Query().Get("before"); before != "" {
		id, err := primitive.ObjectIDFromHex(before)
		if err != nil {
			http.Error(w, "invalid page", 400)
			return
		}
		filter["_id"] = bson.M{"$lt": id}
	}
	cur, err := s.actors.Find(ctx, filter, options.Find().SetSort(bson.D{{Key: "_id", Value: -1}}).SetLimit(21))
	list := []digitalActor{}
	if err != nil || cur.All(ctx, &list) != nil {
		http.Error(w, "actors unavailable", 503)
		return
	}
	next := ""
	if len(list) > 20 {
		list = list[:20]
		next = list[19].ID.Hex()
	}
	respond(w, 200, map[string]any{"actors": list, "next": next})
}
func (s *Service) checkActors(ctx context.Context, tenant primitive.ObjectID, cast []ref) error {
	for _, c := range cast {
		if c.Actor == "" {
			continue
		}
		var a digitalActor
		if err := s.actors.FindOne(ctx, scoped(tenant, c.Actor)).Decode(&a); err != nil {
			return err
		}
		if !a.valid() || c.Look == nil || *a.Look != *c.Look {
			return invalid
		}
	}
	return nil
}
