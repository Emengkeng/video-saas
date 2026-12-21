package production

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gorilla/mux"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"go.mongodb.org/mongo-driver/mongo/writeconcern"
)

func (r ref) label() string {
	if r.Name != "" {
		return r.Name
	}
	return r.ID
}

type ref struct {
	Actor       string      `json:"actor,omitempty" bson:"actor,omitempty"`
	World       *world      `json:"world,omitempty" bson:"world,omitempty"`
	Role        string      `json:"role,omitempty" bson:"role,omitempty"`
	Look        *appearance `json:"look,omitempty" bson:"look,omitempty"`
	Name        string      `json:"name,omitempty" bson:"name,omitempty"`
	ID          string      `json:"id" bson:"id"`
	Description string      `json:"description" bson:"description"`
	Voice       string      `json:"voice,omitempty" bson:"voice,omitempty"`
}
type SeriesInput struct {
	World         *world         `json:"world,omitempty" bson:"world,omitempty"`
	Relationships []relationship `json:"relationships,omitempty" bson:"relationships,omitempty"`
	Pieces        []piece        `json:"pieces,omitempty" bson:"pieces,omitempty"`
	BibleVersion  int            `json:"bibleVersion,omitempty" bson:"bibleVersion,omitempty"`
	Notes         string         `json:"notes,omitempty" bson:"notes,omitempty"`
	Title         string         `json:"title" bson:"title"`
	Parent        string         `json:"parent,omitempty" bson:"parent,omitempty"`
	Cast          []ref          `json:"cast" bson:"cast"`
	Settings      []ref          `json:"settings" bson:"settings"`
	Approved      bool           `json:"approved" bson:"approved"`
}
type seriesRevision struct {
	ID          primitive.ObjectID `json:"id" bson:"_id"`
	Tenant      primitive.ObjectID `json:"-" bson:"tenantId"`
	Author      primitive.ObjectID `json:"author" bson:"author"`
	Created     time.Time          `json:"created" bson:"created"`
	SeriesInput `bson:",inline"`
}

type Shot struct {
	Day        int         `json:"day,omitempty" bson:"day,omitempty"`
	Events     []knowledge `json:"events,omitempty" bson:"events,omitempty"`
	Transfers  []handoff   `json:"transfers,omitempty" bson:"transfers,omitempty"`
	Placements []placement `json:"placements,omitempty" bson:"placements,omitempty"`
	Setting    string      `json:"setting"`
	Cast       []string    `json:"cast"`
	Speaker    string      `json:"speaker"`
	Line       string      `json:"line"`
	Action     string      `json:"action"`
	Framing    string      `json:"framing"`
	Seconds    int         `json:"seconds"`
}
type plannedShot struct {
	Shot     `bson:",inline"`
	Camera   int    `json:"camera"`
	Start    int    `json:"start"`
	Revision string `json:"revision"`
}
type camera struct {
	ID    int   `json:"idx"`
	Shots []int `json:"active_shot_idxs"`
}
type board struct {
	Shots   []plannedShot `json:"shots"`
	Cameras []camera      `json:"cameras"`
	Seconds int           `json:"seconds"`
}
type StoryInput struct {
	Provider string `json:"provider"`
	Script   string `json:"script"`
	Parent   string `json:"parent,omitempty"`
	Shots    []Shot `json:"shots,omitempty"`
}
type story struct {
	Series     seriesRevision `json:"series"`
	StoryInput `bson:",inline"`
}

func seriesStore(ctx context.Context, d *mongo.Database) (*mongo.Collection, error) {
	const name = "seriesRevisions"
	item := bson.M{"bsonType": "object", "required": bson.A{"id", "description"}, "properties": bson.M{
		"actor": bson.M{"bsonType": "string", "pattern": "^[0-9a-f]{24}$"}, "world": worldSchema(), "role": bson.M{"enum": roles}, "look": appearanceSchema(), "name": bson.M{"bsonType": "string", "maxLength": 120}, "id": bson.M{"bsonType": "string", "pattern": keyPattern.String()}, "description": bson.M{"bsonType": "string", "minLength": 1, "maxLength": 2000}, "voice": bson.M{"bsonType": "string", "pattern": keyPattern.String()}}}
	refs := bson.M{"bsonType": "array", "minItems": 1, "maxItems": 50, "items": item}
	oid := bson.M{"bsonType": "objectId"}
	validator := bson.M{"$jsonSchema": bson.M{"bsonType": "object", "required": bson.A{"_id", "author", "tenantId", "approved", "cast", "settings", "title", "created"}, "properties": bson.M{"bibleVersion": bson.M{"enum": bson.A{1, 2}}, "notes": bson.M{"bsonType": "string", "maxLength": 2000}, "_id": oid, "tenantId": oid, "author": oid, "approved": bson.M{"enum": bson.A{true}}, "created": bson.M{"bsonType": "date"}, "cast": refs, "settings": refs, "title": bson.M{"bsonType": "string", "minLength": 1, "maxLength": 200}}}}
	designSchema(validator["$jsonSchema"].(bson.M)["properties"].(bson.M))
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
	_, err = c.Indexes().CreateOne(ctx, mongo.IndexModel{Keys: bson.D{{Key: "tenantId", Value: 1}, {Key: "created", Value: -1}}})
	return c, err
}

func validRefs(refs []ref, cast bool) bool {
	seen := map[string]bool{}
	for _, a := range refs {
		if len(a.Name) > 120 || strings.TrimSpace(a.Name) != a.Name || strings.ContainsAny(a.Name, "\r\n\x00") || seen[a.ID] || !keyPattern.MatchString(a.ID) || strings.TrimSpace(a.Description) == "" || len(a.Description) > 2000 {
			return false
		}
		if a.Actor != "" && (!cast || a.Look == nil || !primitive.IsValidObjectID(a.Actor) || a.Actor != strings.ToLower(a.Actor)) || !a.validProfile(cast) {
			return false
		}
		seen[a.ID] = true
	}
	return len(refs) > 0 && len(refs) <= 50
}
func (r seriesRevision) validShot(s Shot) bool {
	found := false
	for _, v := range r.Settings {
		if v.ID == s.Setting {
			found = true
		}
	}
	if !found || !r.validPlacements(s) || !r.validEvents(s) || s.Cast == nil || len(s.Cast) > len(r.Cast) {
		return false
	}
	known := map[string]bool{}
	for _, v := range r.Cast {
		if v.Role == "crowd" && s.Speaker == v.ID {
			return false
		}
		known[v.ID] = true
	}
	speaker := s.Speaker == ""
	for _, id := range s.Cast {
		if !known[id] {
			return false
		}
		delete(known, id)
		if id == s.Speaker {
			speaker = true
		}
	}
	return speaker && ((s.Speaker == "" && s.Line == "") || (s.Speaker != "" && strings.TrimSpace(s.Line) != "")) &&
		strings.TrimSpace(s.Action) != "" && strings.TrimSpace(s.Framing) != "" && len(s.Line) <= 2000 && len(s.Action) <= 2000 && len(s.Framing) <= 2000 && (s.Seconds == 4 || s.Seconds == 6 || s.Seconds == 8)
}

func respond(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}
func readBody(w http.ResponseWriter, r *http.Request, v any) bool {
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 256<<10))
	dec.DisallowUnknownFields()
	return dec.Decode(v) == nil && dec.Decode(new(any)) == io.EOF
}
func scoped(tenant primitive.ObjectID, id string) bson.M {
	oid, _ := primitive.ObjectIDFromHex(id)
	return bson.M{"tenantId": tenant, "_id": oid}
}

func (s *Service) stories(w http.ResponseWriter, r *http.Request, tenant, user primitive.ObjectID) {
	ctx := r.Context()
	vars := mux.Vars(r)
	if vars["action"] == "approve" {
		filter := scoped(tenant, vars["id"])
		filter["mode"] = "storyboard"
		filter["status"] = "completed"
		var j Job
		err := s.jobs.FindOneAndUpdate(ctx, filter, bson.M{"$set": bson.M{"approved": true}}, options.FindOneAndUpdate().SetReturnDocument(options.After)).Decode(&j)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		respond(w, 200, j)
		return
	}
	if vars["series"] == "" {
		var in SeriesInput
		if !readBody(w, r, &in) || !in.Approved || in.BibleVersion < 0 || in.BibleVersion > 2 || !in.validDesign() || len(in.Notes) > 2000 || len(in.Title) > 200 || strings.TrimSpace(in.Title) == "" || !validRefs(in.Cast, true) || !validRefs(in.Settings, false) {
			http.Error(w, "invalid or unapproved series", 400)
			return
		}
		if in.Parent != "" && s.series.FindOne(ctx, scoped(tenant, in.Parent)).Err() != nil {
			http.NotFound(w, r)
			return
		}
		if err := s.checkActors(ctx, tenant, in.Cast); err != nil {
			if errors.Is(err, mongo.ErrNoDocuments) || errors.Is(err, invalid) {
				http.Error(w, "unavailable actor or changed portrait", 400)
			} else {
				http.Error(w, "actor library unavailable", 503)
			}
			return
		}
		in.BibleVersion = 2
		rev := seriesRevision{primitive.NewObjectID(), tenant, user, time.Now().UTC(), in}
		if _, err := s.series.InsertOne(ctx, rev); err != nil {
			http.Error(w, "series unavailable", 503)
			return
		}
		respond(w, 201, rev)
		return
	}
	var rev seriesRevision
	if err := s.series.FindOne(ctx, scoped(tenant, vars["series"])).Decode(&rev); err != nil {
		http.NotFound(w, r)
		return
	}
	if r.Method == "GET" {
		respond(w, 200, rev)
		return
	}
	var in StoryInput
	key := r.Header.Get("Idempotency-Key")
	if !keyPattern.MatchString(key) || !readBody(w, r, &in) || strings.TrimSpace(in.Script) == "" || len(in.Script) > 60000 {
		http.Error(w, "invalid story request", 400)
		return
	}
	if in.Parent != "" {
		filter := scoped(tenant, in.Parent)
		filter["mode"] = "storyboard"
		filter["status"] = "completed"
		if s.jobs.FindOne(ctx, filter).Err() != nil {
			http.NotFound(w, r)
			return
		}
	}
	switch in.Provider {
	case "openai":
		http.Error(w, "use metered generation quotes", 403)
		return
	case "manual":
		if len(in.Shots) == 0 || len(in.Shots) > 75 {
			http.Error(w, "expected 1–75 shots", 400)
			return
		}
		for _, v := range in.Shots {
			if !rev.validShot(v) {
				http.Error(w, "invalid shot references or timing", 400)
				return
			}
		}
	default:
		http.Error(w, "unknown planner", 400)
		return
	}
	data := story{rev, in}
	raw, _ := json.Marshal(data)
	hash := digest(raw)
	now := time.Now().UTC()
	j := Job{ID: primitive.NewObjectID(), Tenant: tenant, User: user, Key: key, Revision: hash, Mode: "storyboard", Clips: 1, Status: "queued", Stage: "storyboard", Completed: []string{}, Created: now, Updated: now, Due: &now, Story: &data}
	_, err := s.jobs.InsertOne(ctx, j)
	if mongo.IsDuplicateKeyError(err) {
		err = s.jobs.FindOne(ctx, bson.M{"tenantId": tenant, "key": key}).Decode(&j)
	}
	if err != nil {
		http.Error(w, "storage unavailable", 503)
		return
	}
	if j.Mode != "storyboard" || j.Revision != hash {
		http.Error(w, "idempotency conflict", 409)
		return
	}
	w.Header().Set("Location", "/api/productions/"+j.ID.Hex())
	respond(w, 202, j)
}

func (s *Service) storyFiles(j Job) (string, error) {
	dir, err := directory(s.root, true, j.Tenant.Hex(), j.ID.Hex())
	if err != nil {
		return "", err
	}
	data, err := json.Marshal(j.Story)
	if err != nil || digest(data) != j.Revision {
		return "", invalid
	}
	file := filepath.Join(dir, "story.json")
	tmp, err := os.CreateTemp(dir, ".story-")
	if err != nil {
		return "", err
	}
	defer os.Remove(tmp.Name())
	_, err = tmp.Write(data)
	if err = errors.Join(err, tmp.Close()); err != nil {
		return "", err
	}
	if err = os.Link(tmp.Name(), file); err != nil {
		if !os.IsExist(err) {
			return "", err
		}
		f, e := regular(file)
		if e != nil {
			return "", e
		}
		defer f.Close()
		previous, e := io.ReadAll(io.LimitReader(f, int64(len(data)+1)))
		if e != nil || !bytes.Equal(previous, data) {
			return "", invalid
		}
	}
	return dir, nil
}
func (s *Service) readBoard(j Job) (board, error) {
	var b board
	dir, err := directory(s.root, false, j.Tenant.Hex(), j.ID.Hex())
	if err != nil {
		return b, err
	}
	file, err := regular(filepath.Join(dir, "board.json"))
	if err != nil {
		return b, err
	}
	defer file.Close()
	dec := json.NewDecoder(io.LimitReader(file, 2<<20))
	dec.DisallowUnknownFields()
	if dec.Decode(&b) != nil || len(b.Shots) < 1 || len(b.Shots) > 75 {
		return b, invalid
	}
	total := 0
	for _, v := range b.Shots {
		if v.Revision != j.Story.Series.ID.Hex() || !j.Story.Series.validShot(v.Shot) || v.Start != total || v.Camera < 0 || v.Camera >= len(b.Cameras) {
			return b, invalid
		}
		total += v.Seconds
	}
	seen := make([]bool, len(b.Shots))
	for idx, cam := range b.Cameras {
		if idx != cam.ID || len(cam.Shots) == 0 {
			return b, invalid
		}
		for _, shotIndex := range cam.Shots {
			if shotIndex < 0 || shotIndex >= len(b.Shots) || seen[shotIndex] || b.Shots[shotIndex].Camera != idx {
				return b, invalid
			}
			seen[shotIndex] = true
		}
	}
	for _, ok := range seen {
		if !ok {
			return b, invalid
		}
	}
	if total != b.Seconds {
		return b, invalid
	}
	return b, nil
}
