# P06 and P07 engineering evidence

## What ran locally

The [episode editor](../../contracts/EPISODES.md) combines previously settled video, optional synchronized video and dialogue using explicit shot IDs. The authenticated integration test uses synthetic source clips and tones. The separate long-duration test builds an original English radio play, The Last Crossing, from 75 eight-second cues. Two local Flite voices read the lines against simple timing slates. The script is in [longform_test.go](../../apps/saas/backend/internal/production/longform_test.go).

The stress runs repeat this reel three and six times using hard links to the same intermediate files. They exercise concatenation, decoding, audio duration, frame count and subtitle offsets. They cannot measure a model's acting, character continuity, generation speed, production storage footprint, or the cost of an hour of original footage.

| Target | Video duration | Audio duration | Frames at 24 fps | SRT cues | Local final mux |
| --- | ---: | ---: | ---: | ---: | ---: |
| 10 min | 599.999 s | 600 s | 14,400 | 75 | 2.66 s |
| 30 min | 1,799.999 s | 1,800 s | 43,200 | 225 | 7.72 s |
| 60 min | 3,599.999 s | 3,600 s | 86,400 | 450 | 15.25 s |

These are observations from one disposable 320×180 run. Fixture synthesis and normalization took another 18.73 seconds. Each file passed a full FFmpeg decode. A one-millisecond difference in reported end times says nothing about phoneme synchronization. Captions use shot intervals.

## Reproduce

Use the root prerequisites plus FFmpeg with flite, drawtext and libx264. The opt-in duration test writes to a temporary directory and removes it at exit.

```sh
cd apps/saas/backend
LONGFORM_TEST=1 go test -timeout 10m -count=1 -v -run TestLongform ./internal/production
```

Run make production-test from the root for disposable MongoDB, Redis and worker coverage. Use STUDIO_BROWSER_TEST=1 make production-test to include Chromium with the frontend dependencies installed. This run stubs the shell identity display and uses the Go endpoints for production, generation and exports. The test covers a dialogue quote, double reservation requests, lip-sync selection, a mismatched take, owner and tenant checks, an over-quota request, duplicate submits, a deleted checkpoint, two episodes, mixed silent and spoken chapters, expiry, quota recovery and ledger survival. The browser selects explicit takes and downloads both assets. The local rollback exercise pauses submissions and reopens with generation disabled before resuming via the simulation service.

## Still open for P19

Use approved accounts and a separate agreed ceiling. Start with 30 seconds, then one and five minutes. Compare accepted shots, retake count, audio alignment, captions, lip motion, cast appearance, provider failures, billed amounts and cost per usable minute. Review an original ten-minute pilot before commissioning 30- or 60-minute films. Require multi-episode visual review, production resolution, realistic storage pressure, vendor licensing checks and staging restore evidence before release. The live fal adapter has only been tested against simulated responses.
