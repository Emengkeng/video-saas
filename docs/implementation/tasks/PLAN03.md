# PLAN03 — Lock takes, pauses and mouth cues

Status — planned. Requires [PLAN02](PLAN02.md).

## Implementation boundary

Measure actual samples, schedule pauses and map Rhubarb cues onto line-local time. Expose a documented degraded mode for missing cues.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Change a take length, test a silent line and detect overlap. Confirm mouth rest after the final cue and an audio boundary within one frame.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
