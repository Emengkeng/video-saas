# CAM01 — Plan coverage and screen direction

Status — planned. Requires [PLAN04](PLAN04.md).

## Implementation boundary

Choose establishing, dialogue, reaction and two-person shots from speaker turns and interaction markers. Preserve the line of action.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Verify that the lantern exchange keeps both hands in frame. Flag an unmotivated side reversal and avoid a cut inside a locked contact.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
