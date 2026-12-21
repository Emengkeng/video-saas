package production

import "testing"

func TestTimelineValidation(t *testing.T) {
	r := SeriesInput{Cast: []ref{{ID: "a"}, {ID: "b"}, {ID: "team", Role: "crowd"}}, Pieces: []piece{{ID: "key", Kind: "prop"}, {ID: "coat", Kind: "outfit"}}}
	s := Shot{Day: 2, Cast: []string{"a", "team"}, Events: []knowledge{{"a", "learn", "Under the mat"}}, Placements: []placement{{"key", "a"}}, Transfers: []handoff{{"key", "b"}}}
	if !r.validEvents(s) {
		t.Fatal("previous holder need not be on screen")
	}
	for _, e := range []knowledge{{"a", "guess", "x"}, {"a", "use", " "}, {"team", "learn", "x"}, {"b", "learn", "x"}} {
		bad := s
		bad.Events = []knowledge{e}
		if r.validEvents(bad) {
			t.Fatal(e)
		}
	}
	for _, h := range [][]handoff{{{"key", "b"}, {"key", "a"}}, {{"key", "missing"}}, {{"coat", "a"}}} {
		bad := s
		bad.Transfers = h
		if r.validEvents(bad) {
			t.Fatal(h)
		}
	}
}
