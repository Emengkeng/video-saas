# Directed cuts

This is an optional local workflow for approved media. Go owns sequencing. Redis carries identifiers. Each stage runs independently and uses the same trusted media directory.

| Stage | Working code | Planned extension |
| --- | --- | --- |
| ViMax · plan | Python validates the cut and groups shot indices by camera in first-appearance order | Script analysis, AI direction, camera relationships and shot generation |
| AIDrama · dialogue | TypeScript checks recorded PCM, measures duration and pads short lines with silence | Character voices, provider selection and actual lip movement |
| Toonflow · cut | Timeline adapter assembles ordered clips with optional replacement audio | Storyboard editing and character references |

## Local example

Install the [prerequisites](../../README.md) including Python 3.10+ and start a private local Redis 7 instance. Use the same checkout and media root for each process. Run these in separate terminals from the repo root.

```sh
node services/toonflow/worker.ts plan
node services/toonflow/worker.ts dialogue
node services/toonflow/worker.ts cut
```

The shared TypeScript worker hosts all three stream consumers. The plan worker invokes a fixed Python entry point. The existing worker without arguments continues to process plain assembly. If overriding defaults, set MEDIA_ROOT and REDIS_URL for every worker and REDIS_ADDR for Go.

In a fourth terminal, stage two trusted clips and a voice recording shorter than the second source clip. Use a fresh ID. Dialogue replaces the entire source track for the marked shot, including any music. Mix music separately.

```sh
dir=runtime/studio/revision01
mkdir -p "$dir"
cp /path/to/first.mp4 "$dir/0.mp4"
cp /path/to/second.mp4 "$dir/1.mp4"
ffmpeg -i /path/to/dialogue.wav -ar 24000 -ac 1 -c:a pcm_s16le "$dir/1.wav"
cat >"$dir/shots.json" <<'JSON'
[
  {"clip": 1, "camera": 4, "dialogue": true},
  {"clip": 0, "camera": 4, "dialogue": false}
]
JSON
(cd services/orchestrator && go run . studio revision01 2 --directed)
ffprobe "$dir/movie.mp4"
```

The example plays clip 1 before clip 0. Both share camera 4. Inspect plan.json for the camera groups and 1.voice.wav for the aligned audio. No model is called by this assembly example. See [provider integrations](../../contracts/STORYBOARDS.md) for script planning, video and speech. Re-run the same CLI command to resume after an interrupted submitter. Use a new directory and ID if any source changes or a stage fails. Run make smoke for a self-contained demonstration.
