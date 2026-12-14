# Local animation lab

Run the root make targets in README.md in order. Tested with Node 24.24, Sharp 0.34.5, Python 3.12 and FFmpeg 7.1.6. Check `ffmpeg -filters` for flite. The default demo recreates speech from the committed line manifest and validates duration. Run it from one workspace at a time. Separate workers render B and F, then FFmpeg concatenates video and adds one continuous audio track. A decode and timing check runs before publishing the file locally.

## Edit the short

The local fixture assumes Tess and Kai, scenes B and F, a single lantern, whole-second scene durations, non-overlapping English speech and the same timing anchors as the regression tests. Edit proof-of-concept/story.json. Each beat has scene time, target and action. The trusted compiler emits scene scripts, timed takes and mouth cues. Use the [Rhubarb 1.14.0 release](https://github.com/DanielSWolf/rhubarb-lip-sync/releases/tag/v1.14.0) with its resources on PATH, or set RHUBARB to its executable. From services/animation run the following.

~~~sh
npm run compile
node vendor/char/tools/check.cjs test-scenes/B.char --timeline
node vendor/char/tools/check.cjs test-scenes/F.char --timeline
npm run movie
~~~

Review changed fixtures and update story-specific tests if deliberately changing timing. Do not submit customer text, plugin code or model responses to this demo. Its engine loads JavaScript in process and its authoring syntax is trusted. The next task defines a restricted input boundary.

## Tests

- npm test checks seek order, speech variation, ownership across scenes and duplicate lantern geometry. At frames 376–378 both poses grip the lantern. The local draw guard renders one object. A production ownership event is still needed.
- npm run scenes exports silent previews. A/A2 test sitting, C exchange, D staged block and fall, E/E2 props and drinking, G camera and lighting. E2 uses time-keyed door motion and a visual table offset. It does not persist the new support surface.
- node benchmarks/endurance.cjs samples 72,000 timestamps using repeated poses only.
- python3 benchmarks/run.py > outputs/new.jsonl repeats the CPU benchmark after creating outputs/. Original measurements and projections are retained for comparison. tables.py reads results.jsonl.

The runtime subset is pinned in provenance/source-manifest.json at repository root. Local changes include the per-frame prop guard in vendor/char/src/stage.js. Scene extensions live outside vendor. No upstream sync is required. Keep LICENSE and NOTICE intact.
