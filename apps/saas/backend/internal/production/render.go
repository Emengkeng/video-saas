package production

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
	"io"
	"log/slog"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

var longLine = errors.New("dialogue exceeds shot duration")

func (s *Service) filmDir(j film, create bool) (string, error) {
	return directory(s.root, create, j.Tenant.Hex(), "exports", j.ID.Hex())
}
func (s *Service) filmLoop(ctx context.Context) {
	for ctx.Err() == nil {
		err := s.filmTick(ctx, time.Now().UTC())
		if err == nil {
			continue
		}
		if !errors.Is(err, mongo.ErrNoDocuments) && ctx.Err() == nil {
			slog.Error("export checkpoint unavailable")
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(time.Second):
		}
	}
}
func (s *Service) filmTick(ctx context.Context, now time.Time) error {
	g := s.gen
	// Only terminal exports are eligible for expiry and deletion.
	_, err := g.films.UpdateOne(ctx, bson.M{"environment": g.env, "expires": bson.M{"$lte": now}, "state": bson.M{"$in": bson.A{"failed", "completed"}}}, bson.M{"$set": bson.M{"state": "deleting", "due": now}})
	if err != nil {
		return err
	}
	var j film
	lease := primitive.NewObjectID()
	f := bson.M{"environment": g.env, "state": bson.M{"$in": bson.A{"queued", "rendering", "deleting"}}, "due": bson.M{"$lte": now}}
	err = g.films.FindOneAndUpdate(ctx, f, bson.M{"$set": bson.M{"lease": lease, "due": now.Add(12 * time.Minute)}}, options.FindOneAndUpdate().SetSort(bson.D{{Key: "due", Value: 1}})).Decode(&j)
	if err != nil {
		return err
	}
	guard := bson.M{"_id": j.ID, "lease": lease}
	if j.State == "deleting" {
		return s.removeFilm(ctx, j, guard)
	}
	work, cancel := context.WithTimeout(ctx, 10*time.Minute)
	defer cancel()
	state := "rendering"
	reason := ""
	dir, err := s.filmDir(j, true)
	if err == nil {
		if now.After(j.Expires) || j.Request.Commercial && !j.RightsUntil.After(now) {
			err = conflict
		} else if j.Done < j.Count {
			err = s.renderShot(work, dir, j)
			if err == nil {
				j.Done++
			}
		} else {
			// A lost checkpoint can be reconstructed from immutable selected takes.
			for n := 0; n < j.Count; n++ {
				file, e := regular(filepath.Join(dir, part(n)))
				if os.IsNotExist(e) {
					j.Done = n
					break
				}
				if e != nil {
					err = e
					break
				}
				file.Close()
			}
			if err == nil && j.Done == j.Count {
				err = joinFilm(work, dir, j)
			}
			if err == nil && j.Done == j.Count {
				state = "completed"
			}
		}
	}
	if ctx.Err() != nil {
		return ctx.Err()
	}
	if err != nil {
		state = "failed"
		reason = "Check source media and storage, then retry."
		if errors.Is(err, longLine) {
			reason = "Dialogue exceeds the shot. Choose a shorter line or a longer shot."
		}
		if errors.Is(err, conflict) {
			reason = "Check source approval and rights."
		}
	}
	_, err = g.films.UpdateOne(ctx, guard, bson.M{"$set": bson.M{"state": state, "done": j.Done, "due": time.Now().UTC(), "error": reason}})
	return err
}
func (s *Service) removeFilm(ctx context.Context, j film, guard bson.M) error {
	dir, err := s.filmDir(j, false)
	if err == nil {
		if err = os.RemoveAll(dir); err != nil {
			return err
		}
	} else if !os.IsNotExist(err) {
		return err
	}
	g := s.gen
	session, err := g.db.Client().StartSession()
	if err != nil {
		return err
	}
	defer session.EndSession(ctx)
	_, err = session.WithTransaction(ctx, func(tx mongo.SessionContext) (any, error) {
		guard["state"] = "deleting"
		res, err := g.films.UpdateOne(tx, guard, bson.M{"$set": bson.M{"state": "deleted", "reserved": int64(0), "segments": bson.A{}, "request.chapters": bson.A{}}})
		if err != nil {
			return nil, err
		}
		if res.MatchedCount != 1 {
			return nil, conflict
		}
		res, err = g.db.Collection("tenants").UpdateOne(tx, bson.M{"_id": j.Tenant, "exportBytes": bson.M{"$gte": j.Reserved}}, bson.M{"$inc": bson.M{"exportBytes": -j.Reserved}})
		if err == nil && res.MatchedCount != 1 {
			err = conflict
		}
		return nil, err
	})
	return err
}
func (s *Service) takePath(ctx context.Context, j film, sh segment, id, kind string) (string, error) {
	op, err := s.source(ctx, j.Tenant, id, sh.Board, sh.Index, kind, j.Request.Commercial)
	if err != nil {
		return "", err
	}
	file, err := s.result(op)
	if err != nil {
		return "", err
	}
	defer file.Close()
	return file.Name(), nil
}
func (s *Service) renderShot(ctx context.Context, dir string, j film) error {
	sh := j.Segments[j.Done]
	video, kind := sh.Pick.Video, "video"
	if sh.Pick.Sync != "" {
		video = sh.Pick.Sync
		kind = "lipsync"
	}
	path, err := s.takePath(ctx, j, sh, video, kind)
	if err != nil {
		return err
	}
	var pcm []byte
	if sh.Pick.Voice != "" {
		voice, e := s.takePath(ctx, j, sh, sh.Pick.Voice, "voice")
		if e != nil {
			return e
		}
		pcm, e = decodeVoice(ctx, voice, sh.Seconds)
		if e != nil {
			return e
		}
	}
	return normalize(ctx, dir, j.Done, path, pcm, sh.Seconds, j.Environment == "simulate")
}
func part(n int) string { return fmt.Sprintf("shot%04d.mkv", n) }
func normalize(ctx context.Context, dir string, n int, path string, pcm []byte, seconds int, simulation bool) error {
	size := "1280:720"
	if simulation {
		size = "320:180"
	}
	sec := strconv.Itoa(seconds)
	if len(pcm) > seconds*96000 {
		return longLine
	}
	samples := make([]byte, seconds*96000)
	copy(samples, pcm)
	vf := "fps=24,scale=" + size + ":force_original_aspect_ratio=decrease,pad=" + size + ":(ow-iw)/2:(oh-ih)/2,setsar=1,tpad=stop_mode=clone:stop_duration=" + sec + ",format=yuv420p"
	args := []string{"-protocol_whitelist", "file", "-f", "mov", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "48000", "-i", "pipe:0", "-map", "0:v:0", "-map", "1:a:0", "-vf", vf, "-t", sec, "-c:v", "libx264", "-preset", "veryfast", "-threads", "2", "-bf", "0", "-maxrate", "4M", "-bufsize", "4M", "-c:a", "pcm_s16le", "-f", "matroska"}
	return encode(ctx, dir, part(n), args, samples, int64(seconds)*900000, seconds)
}
func encode(ctx context.Context, dir, name string, args []string, input []byte, limit int64, seconds int) error {
	tmp, err := os.CreateTemp(dir, ".render-*")
	if err != nil {
		return err
	}
	tmp.Close()
	defer os.Remove(tmp.Name())
	flags := []string{"-v", "error", "-y", "-xerror", "-filter_threads", "1", "-threads", "2"}
	cmd := exec.CommandContext(ctx, "ffmpeg", append(append(flags, args...), "-fs", strconv.FormatInt(limit, 10), tmp.Name())...)
	cmd.Dir = dir
	cmd.Stdin = bytes.NewReader(input)
	if err = cmd.Run(); err != nil {
		return err
	}
	info, err := os.Stat(tmp.Name())
	if err != nil || info.Size() > limit {
		return invalid
	}
	if err = verifyDuration(ctx, tmp.Name(), seconds); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), filepath.Join(dir, name))
}
func verifyDuration(ctx context.Context, path string, seconds int) error {
	data, err := exec.CommandContext(ctx, "ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "default=nw=1:nk=1", path).Output()
	if err != nil {
		return err
	}
	fields := strings.Fields(string(data))
	if len(fields) != 3 || fields[0] != "video" || fields[1] != "audio" {
		return invalid
	}
	length, err := strconv.ParseFloat(fields[2], 64)
	if err != nil || length < float64(seconds)-0.05 || length > float64(seconds)+0.05 {
		return invalid
	}
	return nil
}
func clock(ms int) string {
	return fmt.Sprintf("%02d:%02d:%02d,%03d", ms/3600000, ms/60000%60, ms/1000%60, ms%1000)
}
func joinFilm(ctx context.Context, dir string, j film) error {
	var list, srt strings.Builder
	offset, cue := 0, 0
	for i, sh := range j.Segments {
		file, err := regular(filepath.Join(dir, part(i)))
		if err != nil {
			return err
		}
		file.Close()
		fmt.Fprintf(&list, "file '%s'\nduration %d\n", part(i), sh.Seconds)
		end := offset + sh.Seconds*1000
		if sh.Speaker != "" {
			cue++
			line := strings.Join(strings.Fields(sh.Speaker+": "+sh.Line), " ")
			line = strings.NewReplacer("<", "‹", ">", "›", "{", "(", "}", ")").Replace(line)
			fmt.Fprintf(&srt, "%d\n%s --> %s\n%s\n\n", cue, clock(offset), clock(end), line)
		}
		offset = end
	}
	if err := writeExport(dir, "sequence.txt", list.String()); err != nil {
		return err
	}
	if cue == 0 {
		srt.WriteString("\n")
	}
	if err := writeExport(dir, "captions.srt", srt.String()); err != nil {
		return err
	}
	// PCM intermediates avoid accumulating one AAC priming delay per shot.
	args := []string{"-f", "concat", "-safe", "1", "-i", "sequence.txt", "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy", "-af", "asetpts=N/SR/TB", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-f", "mp4"}
	return encode(ctx, dir, "movie.mp4", args, nil, int64(j.Seconds)*900000, j.Seconds)
}
func writeExport(dir, name, body string) error {
	f, err := os.CreateTemp(dir, ".text-*")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	_, err = io.WriteString(f, body)
	e := f.Close()
	if err != nil {
		return err
	}
	if e != nil {
		return e
	}
	return os.Rename(f.Name(), filepath.Join(dir, name))
}
