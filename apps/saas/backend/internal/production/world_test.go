package production

import (
	"go.mongodb.org/mongo-driver/bson"
	"strings"
	"testing"
)

func TestWorldAndContinuity(t *testing.T) {
	r := SeriesInput{
		World:         &world{Place: "Buea", Period: "2026", Language: "English", Culture: "festival", Style: "Anime"},
		Settings:      []ref{{ID: "house", Description: "Courtyard"}, {ID: "school", Description: "Classroom", World: &world{Place: "Osaka", Period: "1998", Language: "Japanese", Culture: "graduation"}}},
		Cast:          []ref{{ID: "a", Name: "Nia", Description: "curly hair", Voice: "private", Look: &appearance{"adult", "umber", "bun", "black", "rose", false}}, {ID: "b", Name: "Eli", Voice: "speaker2", Description: "short hair"}, {ID: "c", Role: "crowd", Description: "students"}},
		Relationships: []relationship{{"a", "twin", "b"}},
		Pieces:        []piece{{ID: "key", Kind: "prop", Name: "silver key"}, {ID: "dress", Kind: "outfit", Name: "yellow coat"}, {ID: "kid", Kind: "variant", Name: "school years", Character: "a", Age: "child"}},
	}
	if !r.validDesign() {
		t.Fatal("invalid world")
	}
	raw, err := bson.Marshal(r)
	var loaded SeriesInput
	if err != nil || bson.Unmarshal(raw, &loaded) != nil || !loaded.validDesign() {
		t.Fatal("world did not survive Mongo encoding")
	}
	sh := Shot{Setting: "school", Cast: []string{"a", "b"}, Placements: []placement{{"kid", "a"}, {"key", "b"}, {"dress", "a"}}}
	if !loaded.validPlacements(sh) {
		t.Fatal("invalid scene")
	}
	got := loaded.sceneDirection(sh)
	for _, s := range []string{"Osaka", "1998", "Japanese", "graduation", "Anime", "child", "yellow coat", "silver key, held by Eli", "Nia is twin of Eli"} {
		if !strings.Contains(got, s) {
			t.Error(got, s)
		}
	}
	for _, s := range []string{"Buea", "2026", "adult", "rose clothing", "private", "students"} {
		if strings.Contains(got, s) {
			t.Error(got, s)
		}
	}
	next := loaded.sceneDirection(Shot{Setting: "house", Cast: []string{"a"}, Placements: []placement{{"key", "a"}}})
	if !strings.Contains(next, "held by Nia") || !strings.Contains(next, "adult") || !strings.Contains(next, "rose clothing") || strings.Contains(next, "Eli") || strings.Contains(next, "1998") {
		t.Error(next)
	}
	for _, bad := range [][]placement{{{"key", "c"}}, {{"kid", "b"}}, {{"dress", ""}}, {{"missing", "a"}}, {{"key", "a"}, {"key", "b"}}} {
		sh.Placements = bad
		if r.validPlacements(sh) {
			t.Error(bad)
		}
	}
	for _, bad := range [][]relationship{{{"a", "parent", "a"}}, {{"a", "twin", "c"}}, {{"a", "twin", "b"}, {"b", "twin", "a"}}, {{"a", "parent", "b"}, {"b", "adoptive parent", "a"}}} {
		r.Relationships = bad
		if r.validDesign() {
			t.Error(bad)
		}
	}
	r.Relationships = []relationship{{"a", "adoptive parent", "b"}}
	if !r.validDesign() {
		t.Error("adoption should be possible")
	}
	r.Pieces[2].Character = "missing"
	if r.validDesign() {
		t.Error("dangling variant")
	}
}
