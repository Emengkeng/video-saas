# BEAT03 — Schedule concurrent action channels

Status — planned. Requires [BEAT02](BEAT02.md).

## Implementation boundary

Expand beats into start and end ticks. Reserve locomotion, gaze, mouth and hands independently. Sort simultaneous events by stable ID.

## Starting points

Inspect services/animation/proof-of-concept/story.json, proof-of-concept/compile.py and scripts/verify.cjs. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04.

## Acceptance evidence

Allow speech while walking and eye movement while holding. Reject two uses of one hand, overlapping lines on the same mouth and a beat beyond the scene. Test exact boundary reuse.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
