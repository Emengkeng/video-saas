package production

import (
	"go.mongodb.org/mongo-driver/bson"
	"slices"
	"strings"
)

type world struct {
	Place    string `json:"place,omitempty" bson:"place,omitempty"`
	Period   string `json:"period,omitempty" bson:"period,omitempty"`
	Language string `json:"language,omitempty" bson:"language,omitempty"`
	Culture  string `json:"culture,omitempty" bson:"culture,omitempty"`
	Style    string `json:"style,omitempty" bson:"style,omitempty"`
}

type relationship struct {
	From string `json:"from" bson:"from"`
	Kind string `json:"kind" bson:"kind"`
	To   string `json:"to" bson:"to"`
}

type piece struct {
	ID          string `json:"id" bson:"id"`
	Name        string `json:"name" bson:"name"`
	Kind        string `json:"kind" bson:"kind"`
	Description string `json:"description,omitempty" bson:"description,omitempty"`
	Character   string `json:"character,omitempty" bson:"character,omitempty"`
	Age         string `json:"age,omitempty" bson:"age,omitempty"`
}

type placement struct {
	Item  string `json:"item" bson:"item"`
	Actor string `json:"actor,omitempty" bson:"actor,omitempty"`
}

var relations = []string{"parent", "adoptive parent", "stepparent", "sibling", "twin", "spouse", "grandparent", "guardian", "friend", "partner", "rival", "cousin"}
var styles = []string{"Cinematic", "2D animation", "3D animation", "Anime", "Watercolor", "Comic book", "Hand drawn"}
var pieceKinds = []string{"prop", "outfit", "variant"}

func worldSchema() bson.M {
	fields := bson.M{}
	for _, k := range []string{"place", "period", "language", "culture"} {
		fields[k] = bson.M{"bsonType": "string", "maxLength": 400}
	}
	fields["style"] = bson.M{"enum": styles}
	return bson.M{"bsonType": "object", "properties": fields, "additionalProperties": false}
}
func listSchema(keys bson.A, fields bson.M) bson.M {
	return bson.M{"bsonType": "array", "maxItems": 100, "items": bson.M{"bsonType": "object", "required": keys, "properties": fields, "additionalProperties": false}}
}
func designSchema(props bson.M) {
	id := bson.M{"bsonType": "string", "pattern": keyPattern.String()}
	props["world"] = worldSchema()
	props["relationships"] = listSchema(bson.A{"from", "kind", "to"}, bson.M{"from": id, "kind": bson.M{"enum": relations}, "to": id})
	props["pieces"] = listSchema(bson.A{"id", "kind", "name"}, bson.M{"id": id, "name": bson.M{"bsonType": "string", "minLength": 1, "maxLength": 120}, "kind": bson.M{"enum": pieceKinds}, "description": bson.M{"bsonType": "string", "maxLength": 600}, "age": bson.M{"enum": looks["age"]}, "character": id})
}

func (w *world) valid() bool {
	if w == nil {
		return true
	}
	return len(w.Place) <= 400 && len(w.Period) <= 400 && len(w.Language) <= 400 && len(w.Culture) <= 400 && (w.Style == "" || slices.Contains(styles, w.Style))
}

func (r SeriesInput) validDesign() bool {
	if !r.World.valid() || len(r.Relationships) > 100 || len(r.Pieces) > 100 {
		return false
	}
	people := map[string]bool{}
	for _, c := range r.Cast {
		if c.World != nil {
			return false
		}
		if c.Role != "crowd" {
			people[c.ID] = true
		}
	}
	for _, s := range r.Settings {
		if !s.World.valid() {
			return false
		}
	}
	seen := map[relationship]bool{}
	parents := map[string][]string{}
	for _, t := range r.Relationships {
		if !people[t.From] || !people[t.To] || t.From == t.To || !slices.Contains(relations, t.Kind) {
			return false
		}
		if strings.HasSuffix(t.Kind, "parent") || t.Kind == "guardian" {
			parents[t.From] = append(parents[t.From], t.To)
		} else if t.From > t.To {
			t.From, t.To = t.To, t.From
		}
		if seen[t] {
			return false
		}
		seen[t] = true
	}
	// A child cannot also be an ancestor of the same person.
	state := map[string]int{}
	var visit func(string) bool
	visit = func(id string) bool {
		if state[id] != 0 {
			return state[id] == 2
		}
		state[id] = 1
		for _, child := range parents[id] {
			if !visit(child) {
				return false
			}
		}
		state[id] = 2
		return true
	}
	for id := range people {
		if !visit(id) {
			return false
		}
	}
	ids := map[string]bool{}
	for _, p := range r.Pieces {
		if ids[p.ID] || !keyPattern.MatchString(p.ID) || strings.TrimSpace(p.Name) == "" || len(p.Name) > 120 || len(p.Description) > 600 || !slices.Contains(pieceKinds, p.Kind) {
			return false
		}
		ids[p.ID] = true
		if p.Kind == "variant" {
			if !people[p.Character] || p.Age != "" && !slices.Contains(looks["age"], p.Age) {
				return false
			}
		} else if p.Character != "" || p.Age != "" {
			return false
		}
	}
	return true
}
func (r SeriesInput) validPlacements(sh Shot) bool {
	if len(sh.Placements) > len(r.Pieces) {
		return false
	}
	if len(sh.Placements) == 0 {
		return true
	}
	items := map[string]piece{}
	for _, p := range r.Pieces {
		items[p.ID] = p
	}
	used := map[string]bool{}
	for _, x := range sh.Placements {
		p, ok := items[x.Item]
		if !ok || x.Actor != "" && !slices.Contains(sh.Cast, x.Actor) {
			return false
		}
		delete(items, x.Item)
		if p.Kind == "prop" {
			continue
		}
		if x.Actor == "" || p.Kind == "variant" && x.Actor != p.Character || used[p.Kind+":"+x.Actor] {
			return false
		}
		used[p.Kind+":"+x.Actor] = true
	}
	return true
}

func (w *world) cues(local *world) []string {
	var parts []string
	a, b := world{}, world{}
	if w != nil {
		a = *w
	}
	if local != nil {
		b = *local
	}
	for _, pair := range [][3]string{{"Place", a.Place, b.Place}, {"Period", a.Period, b.Period}, {"Language", a.Language, b.Language}, {"Culture", a.Culture, b.Culture}, {"Style", a.Style, b.Style}} {
		value := pair[2]
		if strings.TrimSpace(value) == "" {
			value = pair[1]
		}
		if value != "" {
			parts = append(parts, pair[0]+": "+value)
		}
	}
	return parts
}

// Resolve choices against the pinned snapshot without modifying its cast.
func (r SeriesInput) sceneDirection(sh Shot) string {
	var parts []string
	for _, s := range r.Settings {
		if s.ID == sh.Setting {
			parts = append(parts, r.World.cues(s.World)...)
			parts = append(parts, s.label()+": "+s.Description)
		}
	}
	items := map[string]piece{}
	for _, p := range r.Pieces {
		items[p.ID] = p
	}
	names := map[string]string{}
	for _, c := range r.Cast {
		if !slices.Contains(sh.Cast, c.ID) {
			continue
		}
		names[c.ID] = c.label()
		var changes []string
		for _, x := range sh.Placements {
			if x.Actor != c.ID {
				continue
			}
			p := items[x.Item]
			if p.Kind == "prop" {
				continue
			}
			if c.Look != nil {
				look := *c.Look
				if p.Age != "" {
					look.Age = p.Age
				}
				if p.Kind == "outfit" {
					look.Outfit = ""
				}
				c.Look = &look
			}
			if p.Kind == "variant" && p.Age != "" && c.Look == nil {
				changes = append(changes, "age: "+p.Age)
			}
			changes = append(changes, p.Kind+": "+strings.TrimSpace(p.Name+" "+p.Description))
		}
		parts = append(parts, strings.Join(append([]string{c.direction()}, changes...), ", "))
	}
	for _, t := range r.Relationships {
		if names[t.From] != "" && names[t.To] != "" {
			parts = append(parts, names[t.From]+" is "+t.Kind+" of "+names[t.To])
		}
	}
	for _, x := range sh.Placements {
		p := items[x.Item]
		if p.Kind != "prop" {
			continue
		}
		cue := "Object: " + strings.TrimSpace(p.Name+" "+p.Description)
		if x.Actor != "" {
			cue += ", held by " + names[x.Actor]
		}
		parts = append(parts, cue)
	}
	if r.Notes != "" {
		parts = append(parts, r.Notes)
	}
	return strings.Join(append(parts, sh.Framing, sh.Action), ". ")
}
