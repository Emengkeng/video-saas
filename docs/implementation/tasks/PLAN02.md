# PLAN02 — Cast performers and assign emotion

Status — planned. Requires [PLAN01](PLAN01.md).

## Implementation boundary

Bind screenplay roles to the approved pilot cast, permitted takes and emotion presets. Keep intent separate from facial curves.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Swap the order of two actor records and verify the same cast. Reject a missing role or unavailable voice and flag an unsupported emotion.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
