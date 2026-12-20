package production

import (
	"context"
	"encoding/base64"
	"fmt"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"io"
	"net/http"
	"os/exec"
	"strconv"
	"time"
)

func (s *Service) source(ctx context.Context, t primitive.ObjectID, id, board string, n int, kind string, commercial bool) (operation, error) {
	var o operation
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return o, rejected
	}
	if err = s.gen.ops.FindOne(ctx, s.gen.filter(t, oid)).Decode(&o); err != nil {
		return o, err
	}
	if o.State != "settled" || o.Output == "" || o.Request.Board != board || o.Request.Shot != n || o.Request.Kind != kind || o.Selected == nil {
		return o, conflict
	}
	if commercial && (!o.Request.Commercial || !o.Selected.ValidUntil.After(time.Now())) {
		return o, conflict
	}
	return o, nil
}

// Resolve private inputs immediately before the first submission. Data URLs
// are ephemeral and never stored in the operation or sent to Redis.
func (s *Service) syncInputs(ctx context.Context, o *operation) error {
	r := o.Request
	for _, x := range []struct {
		kind, id, mime string
		out            *string
	}{{"video", r.Video, "video/mp4", &o.Input.VideoData}, {"voice", r.Audio, "audio/mpeg", &o.Input.AudioData}} {
		src, err := s.source(ctx, o.Tenant, x.id, r.Board, r.Shot, x.kind, r.Commercial)
		if err != nil {
			return err
		}
		file, err := s.result(src)
		if err != nil {
			return err
		}
		if x.kind == "voice" {
			if _, err := decodeVoice(ctx, file.Name(), o.Input.Seconds); err != nil {
				file.Close()
				return err
			}
		}
		b, err := io.ReadAll(io.LimitReader(file, (16<<20)+1))
		file.Close()
		if err != nil || len(b) > 16<<20 {
			return invalid
		}
		*x.out = "data:" + x.mime + ";base64," + base64.StdEncoding.EncodeToString(b)
	}
	return nil
}

type groupQuote struct {
	IDs     []primitive.ObjectID `json:"ids"`
	Credits int64                `json:"credits"`
	Items   []operation          `json:"items,omitempty"`
}

func (s *Service) dialogue(w http.ResponseWriter, r *http.Request, action string, t, user primitive.ObjectID) (any, error) {
	ctx := r.Context()
	var group groupQuote
	if action == "reserve" {
		if !readBody(w, r, &group) || len(group.IDs) < 1 || len(group.IDs) > 75 || len(group.Items) > 0 {
			return nil, rejected
		}
		return group, s.gen.reserveDialogue(ctx, t, user, group)
	}
	var in Request
	key := r.Header.Get("Idempotency-Key")
	if !readBody(w, r, &in) || !keyPattern.MatchString(key) || in.Kind != "voice" || in.Shot != 0 {
		return nil, rejected
	}
	var j Job
	f := scoped(t, in.Board)
	f["approved"] = true
	f["status"] = "completed"
	f["mode"] = "storyboard"
	if err := s.jobs.FindOne(ctx, f).Decode(&j); err != nil {
		return nil, err
	}
	if j.Board == nil {
		return nil, rejected
	}
	for i, sh := range j.Board.Shots {
		if sh.Speaker == "" {
			continue
		}
		in.Shot = i
		o, err := s.gen.quote(ctx, s, t, user, digest([]byte(fmt.Sprintf("dialogue/%s/%d", key, i))), in)
		if err != nil {
			return nil, err
		}
		group.Credits += o.Ceiling
		if group.Credits > in.Max {
			return nil, unavailable
		}
		group.IDs = append(group.IDs, o.ID)
		group.Items = append(group.Items, o)
	}
	if len(group.IDs) == 0 {
		return nil, rejected
	}
	return group, nil
}

// Commit the combined hold and all individual dispatch records together.
func (g *generation) reserveDialogue(ctx context.Context, t, user primitive.ObjectID, group groupQuote) error {
	_, err := g.change(ctx, t, group.IDs[0], func(tx mongo.SessionContext, first *operation) error {
		var total int64
		seen := map[int]bool{}
		fresh := first.State == "quoted"
		for i, id := range group.IDs {
			o := first
			if i > 0 {
				o = &operation{}
				if err := g.ops.FindOne(tx, g.filter(t, id)).Decode(o); err != nil {
					return err
				}
			}
			if o.Request.Kind != "voice" || o.Request.Board != first.Request.Board || seen[o.Request.Shot] || fresh != (o.State == "quoted") {
				return conflict
			}
			seen[o.Request.Shot] = true
			total += o.Ceiling
			if !fresh {
				continue
			}
			if time.Now().After(o.Expires) {
				return conflict
			}
			o.ConfirmedBy = user
			o.State = "reserved"
			o.Due = time.Now().UTC()
			o.log("reserved", o.Ceiling, "dialogue")
			if i > 0 {
				o.Version++
				if _, err := g.ops.ReplaceOne(tx, g.filter(t, id), o); err != nil {
					return err
				}
			}
		}
		if total != group.Credits || total > first.Request.Max {
			return conflict
		}
		if !fresh {
			return unchanged
		}
		return g.wallet(tx, t, -total)
	})
	return err
}

func decodeVoice(ctx context.Context, path string, seconds int) ([]byte, error) {
	pcm, err := exec.CommandContext(ctx, "ffmpeg", "-v", "error", "-xerror", "-protocol_whitelist", "file", "-f", "mp3", "-i", path, "-t", strconv.Itoa(seconds+1), "-ac", "1", "-ar", "48000", "-f", "s16le", "pipe:1").Output()
	if err != nil || len(pcm) == 0 {
		return nil, invalid
	}
	if len(pcm) > seconds*96000 {
		return nil, longLine
	}
	return pcm, nil
}
