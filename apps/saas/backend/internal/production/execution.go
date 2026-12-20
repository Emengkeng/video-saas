package production

import (
	"context"
	"errors"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"log/slog"
	"os"
	"path/filepath"
	"time"
)

type outcome struct {
	trace    string
	remote   string
	data     []byte
	declined bool
	pending  bool
}
type executor interface {
	Execute(context.Context, operation) outcome
}

func (s *Service) generationLoop(ctx context.Context) {
	for ctx.Err() == nil {
		err := s.generationTick(ctx, time.Now().UTC())
		if err == nil {
			continue
		}
		if !errors.Is(err, mongo.ErrNoDocuments) && !errors.Is(err, conflict) && ctx.Err() == nil {
			slog.Error("generation dispatch failed", "error", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(500 * time.Millisecond):
		}
	}
}

// Only the transaction that moved a reservation into submitting may POST.
// An abandoned lease is ambiguous even when no remote ID was persisted.
func (s *Service) generationTick(ctx context.Context, now time.Time) error {
	g := s.gen
	var next operation
	err := g.ops.FindOne(ctx, bson.M{"environment": g.env, "state": bson.M{"$in": bson.A{"reserved", "submitting", "polling"}}, "due": bson.M{"$lte": now}}, options.FindOne().SetSort(bson.D{{Key: "due", Value: 1}})).Decode(&next)
	if err != nil {
		return err
	}
	o, err := g.change(ctx, next.Tenant, next.ID, func(tx mongo.SessionContext, o *operation) error {
		if o.Version != next.Version || o.Due.After(now) {
			return conflict
		}
		switch o.State {
		case "reserved":
			return g.begin(tx, o, now)
		case "polling":
			o.State = "submitting"
			o.Due = now.Add(4 * time.Minute)
		case "submitting":
			o.State = "review"
			o.log("expired_lease", 0, "")
		default:
			return conflict
		}
		return nil
	})
	if err != nil || o.State != "submitting" {
		return err
	}
	call, cancel := context.WithTimeout(ctx, 3*time.Minute)
	defer cancel()
	var result outcome
	if o.Request.Kind == "lipsync" && o.Remote == "" {
		if err := s.syncInputs(call, &o); err != nil {
			return g.complete(ctx, o, outcome{declined: true}, "")
		}
	}
	result = g.engine.Execute(call, o)
	name := ""
	if len(result.data) > 0 {
		name = s.saveResult(o, result.data)
	}
	return g.complete(ctx, o, result, name)
}
func (g *generation) complete(ctx context.Context, claimed operation, result outcome, name string) error {
	_, err := g.change(ctx, claimed.Tenant, claimed.ID, func(tx mongo.SessionContext, o *operation) error {
		if o.State != "submitting" || o.Version != claimed.Version {
			return conflict
		}
		if result.trace != "" {
			o.Trace = result.trace
		}
		if result.declined && o.Remote == "" {
			return g.finish(tx, o, false, true, "provider declined")
		}
		if o.Remote == "" && keyPattern.MatchString(result.remote) {
			o.Remote = result.remote
			o.log("accepted", 0, "")
		}
		if name != "" {
			o.Output = name
			return g.finish(tx, o, true, false, "")
		}
		now := time.Now().UTC()
		if result.pending && o.Remote != "" && now.Before(o.Started.Add(time.Hour)) {
			o.State = "polling"
			o.Due = now.Add(10 * time.Second)
			return nil
		}
		o.State = "review"
		o.log("uncertain", 0, "")
		return nil
	})
	return err
}

var outputNames = map[string]string{"lipsync": "synced.mp4", "plan": "plan.json", "image": "image.png", "video": "clip.mp4", "voice": "speech.mp3"}

func (s *Service) saveResult(o operation, b []byte) string {
	dir, err := directory(s.root, true, o.Tenant.Hex(), o.ID.Hex())
	if err != nil {
		return ""
	}
	f, err := os.CreateTemp(dir, ".take-")
	if err != nil {
		return ""
	}
	defer os.Remove(f.Name())
	_, err = f.Write(b)
	if err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	name := outputNames[o.Request.Kind]
	if err != nil || closeErr != nil || os.Link(f.Name(), filepath.Join(dir, name)) != nil {
		return ""
	}
	return name
}
func (s *Service) result(o operation) (*os.File, error) {
	if o.State != "settled" || o.Output == "" || o.Output != outputNames[o.Request.Kind] {
		return nil, invalid
	}
	dir, err := directory(s.root, false, o.Tenant.Hex(), o.ID.Hex())
	if err != nil {
		return nil, err
	}
	return regular(filepath.Join(dir, o.Output))
}
