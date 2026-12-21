package production

import (
	"go.mongodb.org/mongo-driver/bson"
	"strings"
	"testing"
)

func TestBible(t *testing.T) {
	a := ref{ID: "lead", Name: "Nía", Voice: "privateVoice", Description: "blue coat", Role: "main", Look: &appearance{"adult", "umber", "curls", "black", "teal", true}}
	group := ref{ID: "guests", Description: "wedding guests", Role: "crowd"}
	b := seriesRevision{SeriesInput: SeriesInput{BibleVersion: 1, Notes: "Rain all night", Cast: []ref{a, group}, Settings: []ref{{ID: "hall", Description: "town hall"}}}}
	raw, err := bson.Marshal(b)
	var saved seriesRevision
	if err != nil || bson.Unmarshal(raw, &saved) != nil || !validRefs(saved.Cast, true) || saved.BibleVersion != 1 {
		t.Fatal("invalid round trip")
	}
	prompt := planPrompt(payload{Series: &saved, Prompt: "A wedding"})
	for _, s := range []string{"Rain all night", "Nía", "teal clothing", "wedding guests", "glasses"} {
		if !strings.Contains(prompt, s) {
			t.Error(s)
		}
	}
	if strings.Contains(prompt, a.Voice) {
		t.Error("voice alias leaked")
	}
	sh := Shot{Setting: "hall", Cast: []string{"lead", "guests"}, Line: "Hello", Speaker: "guests", Action: "cheer", Seconds: 4, Framing: "wide"}
	if b.validShot(sh) {
		t.Error("crowd cannot speak")
	}
	sh.Speaker = "lead"
	if !b.validShot(sh) {
		t.Error("lead should speak")
	}
	a.Look.Age = "invalid"
	if validRefs([]ref{a}, true) {
		t.Error("invalid look accepted")
	}
	group.Voice = "alias"
	if validRefs([]ref{group}, true) || validRefs([]ref{a}, false) {
		t.Error("invalid reference accepted")
	}
}
