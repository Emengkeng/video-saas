package production

import (
	"fmt"
	"slices"
	"strings"

	"go.mongodb.org/mongo-driver/bson"
)

// The optional fields live on the same immutable revision as the cast.
// Keep these plain-language choices aligned with the portrait editor.
type appearance struct {
	Age     string `json:"age" bson:"age"`
	Skin    string `json:"skin" bson:"skin"`
	Hair    string `json:"hair" bson:"hair"`
	Color   string `json:"color" bson:"color"`
	Outfit  string `json:"outfit" bson:"outfit"`
	Glasses bool   `json:"glasses" bson:"glasses"`
}

var roles = []string{"main", "supporting", "recurring", "extra", "crowd"}
var looks = map[string][]string{
	"age":    {"child", "teen", "adult", "senior"},
	"skin":   {"porcelain", "sand", "golden", "bronze", "umber", "deep brown"},
	"hair":   {"cropped", "curls", "bob", "bun", "waves", "coils", "shaved", "fringe"},
	"color":  {"black", "chestnut", "honey", "silver", "auburn"},
	"outfit": {"indigo", "teal", "rose", "amber", "sage", "slate", "plum", "sky"},
}

func appearanceSchema() bson.M {
	props := bson.M{"glasses": bson.M{"bsonType": "bool"}}
	for key, choices := range looks {
		props[key] = bson.M{"enum": choices}
	}
	return bson.M{"bsonType": "object", "required": bson.A{"age", "skin", "hair", "color", "outfit", "glasses"}, "properties": props, "additionalProperties": false}
}

func (r ref) validProfile(cast bool) bool {
	if !cast {
		return r.Role == "" && r.Look == nil && r.Voice == ""
	}
	if r.Role == "crowd" {
		return r.Voice == "" && r.Look == nil
	}
	if r.Role != "" && !slices.Contains(roles, r.Role) || !keyPattern.MatchString(r.Voice) || len(r.Voice) > 80 {
		return false
	}
	if a := r.Look; a != nil {
		for k, v := range map[string]string{"age": a.Age, "hair": a.Hair, "color": a.Color, "skin": a.Skin, "outfit": a.Outfit} {
			if !slices.Contains(looks[k], v) {
				return false
			}
		}
	}
	return true
}

func (r ref) direction() string {
	parts := []string{r.label()}
	if r.Role != "" {
		parts = append(parts, r.Role)
	}
	if a := r.Look; a != nil {
		hair := a.Color + " " + a.Hair + " hair"
		if a.Hair == "shaved" {
			hair = "shaved head"
		}
		parts = append(parts, fmt.Sprintf("%s, %s skin, %s", a.Age, a.Skin, hair))
		if a.Outfit != "" {
			parts = append(parts, a.Outfit+" clothing")
		}
		if a.Glasses {
			parts = append(parts, "glasses")
		}
	}
	if r.Description != r.label() {
		parts = append(parts, r.Description)
	}
	return strings.Join(parts, ", ")
}
