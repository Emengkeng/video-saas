package production

import (
	"context"
	"errors"
	"os"
	"sort"
	"strings"
	"time"
	"unicode/utf8"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// Each ID is a separately budgeted deployment of a model/account pair.
// Rates are integer customer credits and estimated upstream USD millionths per unit.
type Route struct {
	ID         string            `json:"id" bson:"id"`
	Model      string            `json:"model" bson:"model"`
	Enabled    bool              `json:"enabled" bson:"enabled"`
	Credits    int64             `json:"credits" bson:"credits"`
	Micros     int64             `json:"micros" bson:"micros"`
	Daily      int64             `json:"dailyMicros" bson:"daily"`
	Monthly    int64             `json:"monthlyMicros" bson:"monthly"`
	Quality    int               `json:"quality" bson:"quality"`
	Priority   int               `json:"priority" bson:"priority"`
	Limit      int64             `json:"concurrency" bson:"limit"`
	Commercial bool              `json:"commercial" bson:"commercial"`
	License    string            `json:"license" bson:"license"`
	ValidUntil time.Time         `json:"verifiedUntil" bson:"validUntil"`
	Voices     map[string]string `json:"voices,omitempty" bson:"voices,omitempty"`
}
type deployment struct {
	Route       `bson:",inline"`
	Environment string             `json:"environment" bson:"environment"`
	Revision    primitive.ObjectID `json:"revision" bson:"revision"`
	HoldUntil   time.Time          `json:"holdUntil" bson:"holdUntil"`
	Active      int64              `json:"active" bson:"active"`
	Success     int64              `json:"success" bson:"success"`
	Failure     int64              `json:"failure" bson:"failure"`
}
type modelSpec struct{ Provider, Kind, Unit string }

var catalog = map[string]modelSpec{
	"sync-lipsync-v2":        {"fal", "lipsync", "second"},
	"gpt-4o-mini":            {"openai", "plan", "script"},
	"gemini-3.5-flash":       {"google", "plan", "script"},
	"gemini-3.1-flash-image": {"google", "image", "frame"},
	"flux-schnell":           {"fal", "image", "frame"},
	"veo-3.1-lite":           {"fal", "video", "second"},
	"gen4.5":                 {"runway", "video", "second"},
	"eleven_multilingual_v2": {"elevenlabs", "voice", "character"},
	"gpt-4o-mini-tts":        {"openai", "voice", "character"},
}

func (r Route) valid() bool {
	if !keyPattern.MatchString(r.ID) || catalog[r.Model].Kind == "" || r.Quality < 1 || r.Quality > 100 || r.Priority < 0 || r.Priority > 1000 || r.Limit < 1 || r.Limit > 1000 {
		return false
	}
	if r.Credits < 1 || r.Credits > 1000000 || r.Micros < 1 || r.Micros > 100000000 || r.Daily < 1 || r.Monthly < r.Daily || r.Monthly > 1000000000000 {
		return false
	}
	if len(r.License) > 500 || r.Commercial && (strings.TrimSpace(r.License) == "" || r.ValidUntil.IsZero()) {
		return false
	}
	for k, v := range r.Voices {
		if !keyPattern.MatchString(k) || !keyPattern.MatchString(v) {
			return false
		}
	}
	return true
}

type choice struct {
	ID         string             `json:"id"`
	Revision   primitive.ObjectID `json:"revision"`
	Model      string             `json:"model"`
	Provider   string             `json:"provider"`
	Quality    int                `json:"quality"`
	Priority   int                `json:"priority"`
	Price      int64              `json:"credits"`
	Cost       int64              `json:"-"`
	License    string             `json:"license"`
	ValidUntil time.Time          `json:"verifiedUntil"`
}
type Request struct {
	Video      string `json:"video,omitempty"`
	Audio      string `json:"audio,omitempty"`
	Kind       string `json:"kind"`
	Board      string `json:"board,omitempty"`
	Shot       int    `json:"shot"`
	Series     string `json:"series,omitempty"`
	Script     string `json:"script,omitempty"`
	Mode       string `json:"mode"`
	Max        int64  `json:"maxCredits"`
	Commercial bool   `json:"commercial"`
	Minimum    int    `json:"minQuality"`
	Pin        string `json:"pinnedModel,omitempty"`
}
type payload struct {
	VideoData string `bson:"-"`
	AudioData string `bson:"-"`
	Prompt    string
	Voice     string
	Seconds   int
	Series    *seriesRevision
}

func units(kind string, p payload) int64 {
	switch kind {
	case "video", "lipsync":
		return int64(p.Seconds)
	case "voice":
		return int64(utf8.RuneCountInString(p.Prompt))
	}
	return 1
}

var rejected = errors.New("invalid generation request")
var unavailable = errors.New("no eligible route within limits")
var conflict = errors.New("request conflict")
var noFunds = errors.New("insufficient credits")

func (s *Service) input(ctx context.Context, tenant primitive.ObjectID, r Request) (payload, error) {
	var p payload
	if r.Max < 1 || r.Max > 2000000000 || r.Minimum < 0 || r.Minimum > 100 || (r.Mode != "economy" && r.Mode != "balanced" && r.Mode != "cinematic") {
		return p, rejected
	}
	if r.Kind != "lipsync" && (r.Video != "" || r.Audio != "") {
		return p, rejected
	}
	if r.Kind == "plan" {
		if strings.TrimSpace(r.Script) == "" || len(r.Script) > 60000 || r.Board != "" || r.Shot != 0 {
			return p, rejected
		}
		var series seriesRevision
		if err := s.series.FindOne(ctx, scoped(tenant, r.Series)).Decode(&series); err != nil {
			return p, err
		}
		p.Series = &series
		p.Prompt = r.Script
		return p, nil
	}
	if r.Script != "" || r.Series != "" {
		return p, rejected
	}
	filter := scoped(tenant, r.Board)
	filter["approved"] = true
	filter["status"] = "completed"
	filter["mode"] = "storyboard"
	var j Job
	if err := s.jobs.FindOne(ctx, filter).Decode(&j); err != nil {
		return p, err
	}
	if j.Board == nil || j.Story == nil || r.Shot < 0 || r.Shot >= len(j.Board.Shots) {
		return p, rejected
	}
	sh := j.Board.Shots[r.Shot]
	p.Seconds = sh.Seconds
	var parts []string
	for _, setting := range j.Story.Series.Settings {
		if setting.ID == sh.Setting {
			parts = append(parts, setting.label()+": "+setting.Description)
		}
	}
	for _, a := range j.Story.Series.Cast {
		for _, id := range sh.Cast {
			if id == a.ID {
				parts = append(parts, a.direction())
			}
		}
		if sh.Speaker == a.ID {
			p.Voice = a.Voice
		}
	}
	switch r.Kind {
	case "lipsync":
		if sh.Speaker == "" {
			return p, rejected
		}
		if _, err := s.source(ctx, tenant, r.Video, r.Board, r.Shot, "video", r.Commercial); err != nil {
			return p, err
		}
		if _, err := s.source(ctx, tenant, r.Audio, r.Board, r.Shot, "voice", r.Commercial); err != nil {
			return p, err
		}
	case "voice":
		if sh.Speaker == "" || p.Voice == "" || strings.TrimSpace(sh.Line) == "" {
			return p, rejected
		}
		p.Prompt = sh.Line
	case "video", "image":
		if j.Story.Series.Notes != "" {
			parts = append(parts, j.Story.Series.Notes)
		}
		p.Prompt = strings.Join(append(parts, sh.Framing, sh.Action), ". ")
	default:
		return p, rejected
	}
	return p, nil
}
func eligible(d deployment, r Request, p payload, now time.Time) bool {
	spec := catalog[d.Model]
	if !d.Enabled || !d.valid() || spec.Kind != r.Kind || d.HoldUntil.After(now) || d.Active >= d.Limit || d.Quality < r.Minimum || r.Pin != "" && r.Pin != d.Model {
		return false
	}
	if r.Commercial && (!d.Commercial || !d.ValidUntil.After(now)) {
		return false
	}
	if r.Kind == "voice" && d.Voices[p.Voice] == "" {
		return false
	}
	if d.Model == "gen4.5" && utf8.RuneCountInString(p.Prompt) > 1000 {
		return false
	}
	if r.Kind == "video" && len(p.Prompt) > 20000 {
		return false
	}
	return d.Environment == "simulate" || os.Getenv("GENERATION_KEY_"+d.ID) != ""
}
func rank(routes []choice, mode string) {
	sort.Slice(routes, func(i, j int) bool {
		a, b := routes[i], routes[j]
		if mode == "cinematic" && a.Quality != b.Quality {
			return a.Quality > b.Quality
		}
		if mode == "balanced" {
			left, right := a.Price*int64(b.Quality), b.Price*int64(a.Quality)
			if left != right {
				return left < right
			}
		}
		if a.Price != b.Price {
			return a.Price < b.Price
		}
		if a.Cost != b.Cost {
			return a.Cost < b.Cost
		}
		if a.Priority != b.Priority {
			return a.Priority < b.Priority
		}
		return a.ID < b.ID
	})
}
func (g *generation) routes(ctx context.Context, r Request, p payload, now time.Time) ([]choice, error) {
	cur, err := g.providers.Find(ctx, bson.M{"environment": g.env, "enabled": true}, options.Find().SetLimit(200))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var list []choice
	for cur.Next(ctx) {
		var d deployment
		if err = cur.Decode(&d); err != nil {
			return nil, err
		}
		if !eligible(d, r, p, now) {
			continue
		}
		n := units(r.Kind, p)
		c := choice{d.ID, d.Revision, d.Model, catalog[d.Model].Provider, d.Quality, d.Priority, n * d.Credits, n * d.Micros, d.License, d.ValidUntil}
		if c.Price > r.Max {
			continue
		}
		ok, err := g.fits(ctx, d, c.Cost, now)
		if err != nil {
			return nil, err
		}
		if ok {
			list = append(list, c)
		}
	}
	if err = cur.Err(); err != nil {
		return nil, err
	}
	if len(list) == 0 {
		return nil, unavailable
	}
	rank(list, r.Mode)
	if len(list) > 8 {
		list = list[:8]
	}
	return list, nil
}
func (g *generation) fits(ctx context.Context, d deployment, cost int64, now time.Time) (bool, error) {
	for k, cap := range g.windows(d, now) {
		var rec struct{ Used int64 }
		err := g.budgets.FindOne(ctx, bson.M{"_id": k}).Decode(&rec)
		if err != nil && !errors.Is(err, mongo.ErrNoDocuments) {
			return false, err
		}
		if rec.Used+cost > cap {
			return false, nil
		}
	}
	return true, nil
}
func (g *generation) windows(d deployment, t time.Time) map[string]int64 {
	prefix := g.env + ":" + d.ID + ":"
	return map[string]int64{prefix + t.UTC().Format("2006-01-02"): d.Daily, prefix + t.UTC().Format("2006-01"): d.Monthly}
}
