package production

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

// The Last Crossing. Each row is a radio exchange in five beats. The artwork
// is a timing slate. Longer runs repeat the reel to stress muxing and offsets.
var crossing = []string{
	"Harbor calling the last ferry.|Mara here. We are tied up.|The dock camera shows an empty berth.|Then who am I talking to?|Someone is using our call sign.",
	"Mara give me the lamp code.|Red red white.|That code expired yesterday.|My clock stopped in the storm.|Read the number on the pier.",
	"I see a seven painted blue.|We lost pier seven last spring.|There are people on it now.|How many can you see?|Eleven children and their teacher.",
	"Stay on the radio.|The children are waving tickets.|Ask where they came from.|They say the island school.|That school closed after the flood.",
	"Can you hear a bell?|Three rings and a pause.|That is the old warning bell.|There is no wind here.|Get those children aboard.",
	"The ramp is stuck halfway.|Look under the yellow cover.|There is a handle underneath.|Turn it toward the water.|The ramp is down.",
	"Count them across the line.|One pair at a time.|Do you have all eleven?|Ten and the teacher.|One went back for a bag.",
	"What color is the bag?|Green with a silver buckle.|I know that bag.|Tell me where to look.|Under the stairs by the pump.",
	"I found a boy asleep.|Ask him for his name.|He says his name is Tomas.|That was my name at school.|He says he knows your voice.",
	"Mara bring him to the radio.|He wants to tell you something.|I am listening.|He says the bridge will fall.|Which bridge does he mean?",
	"The bridge above the channel.|We have a train due now.|Call the station and stop it.|They will need a reason.|Tell them to check the west support.",
	"The signal has turned red.|Can you see the engine?|It stopped before the river.|The water is getting rough.|I can see the bridge moving.",
	"The west support is gone.|We felt it from here.|Mara do you still see the pier?|Only the posts are left.|Bring everyone home.",
	"We are coming through the fog.|I see your running lights.|The seats are empty now.|Are you alone on board?|There is a bag by the wheel.",
	"Leave it at the harbor office.|The buckle is still warm.|I thought I lost it in the flood.|The boy left you a note.|It says we all made it home.",
}

func TestLongform(t *testing.T) {
	if os.Getenv("LONGFORM_TEST") != "1" {
		t.Skip("opt-in 10/30/60 minute timing test")
	}
	dir := t.TempDir()
	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Minute)
	defer cancel()
	j := film{}
	start := time.Now()
	for scene, row := range crossing {
		for beat, line := range strings.Split(row, "|") {
			n := len(j.Segments)
			who, voice := "Harbor", "kal"
			if beat%2 == 1 {
				who, voice = "Mara", "slt"
			}
			text := filepath.Join(dir, "line.txt")
			if err := os.WriteFile(text, []byte(line), 0600); err != nil {
				t.Fatal(err)
			}
			cmd := exec.CommandContext(ctx, "ffmpeg", "-v", "error", "-f", "lavfi", "-i", "flite=textfile=line.txt:voice="+voice, "-ar", "48000", "-ac", "1", "-f", "s16le", "pipe:1")
			cmd.Dir = dir
			audio, err := cmd.Output()
			if err != nil || len(audio) == 0 {
				t.Fatal("speech fixture", err)
			}
			video := filepath.Join(dir, "fixture.mp4")
			color := "102542"
			if who == "Mara" {
				color = "16443f"
			}
			label := fmt.Sprintf("The last crossing   /   %02d   /   %s", scene+1, who)
			filter := "drawtext=fontcolor=white:fontsize=14:x=16:y=24:text='" + label + "',drawbox=x=16:y=84:w=" + fmt.Sprint(28+beat*54) + ":h=4:color=orange:t=fill"
			if b, e := exec.CommandContext(ctx, "ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0x"+color+":s=320x180:r=24", "-frames:v", "1", "-vf", filter, "-c:v", "libx264", "-threads", "1", video).CombinedOutput(); e != nil {
				t.Fatalf("%s %v", b, e)
			}
			if err = normalize(ctx, dir, n, video, audio, 8, true); err != nil {
				t.Fatalf("shot %d: %v", n, err)
			}
			j.Segments = append(j.Segments, segment{Speaker: who, Line: line, Seconds: 8})
		}
	}
	t.Log("fixture speech, slates and 75 normalizations", time.Since(start))
	for _, minutes := range []int{10, 30, 60} {
		for len(j.Segments) < minutes*60/8 {
			i := len(j.Segments)
			if err := os.Link(filepath.Join(dir, part(i%75)), filepath.Join(dir, part(i))); err != nil {
				t.Fatal(err)
			}
			j.Segments = append(j.Segments, j.Segments[i%75])
		}
		j.Seconds = minutes * 60
		start = time.Now()
		if err := joinFilm(ctx, dir, j); err != nil {
			t.Fatalf("join %d: %v", minutes, err)
		}
		t.Log(minutes, "minute mux", time.Since(start))
		captions, err := os.ReadFile(filepath.Join(dir, "captions.srt"))
		if err != nil || !strings.Contains(string(captions), "--> "+clock(j.Seconds*1000)) || strings.Count(string(captions), " --> ") != len(j.Segments) {
			t.Fatal("caption drift")
		}
		file := filepath.Join(dir, "movie.mp4")
		b, e := exec.CommandContext(ctx, "ffprobe", "-v", "error", "-show_entries", "stream=duration,nb_frames", "-of", "csv=p=0", file).Output()
		t.Log(string(b))
		if e != nil || !strings.Contains(string(b), fmt.Sprintf(",%d\n", j.Seconds*24)) {
			t.Fatal("frame drift")
		}
		if err := exec.CommandContext(ctx, "ffmpeg", "-v", "error", "-xerror", "-i", file, "-f", "null", "-").Run(); err != nil {
			t.Fatal(err)
		}
	}
}
func TestCaptionClock(t *testing.T) {
	if clock(3600000) != "01:00:00,000" || clock(59999) != "00:00:59,999" {
		t.Fatal("invalid caption clock")
	}
	if normalize(context.Background(), t.TempDir(), 0, "", make([]byte, 384001), 4, true) != longLine {
		t.Fatal("would truncate dialogue")
	}
}
