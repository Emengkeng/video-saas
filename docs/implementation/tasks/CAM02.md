# CAM02 — Solve framing, tracking and zoom

Status — planned. Requires [CAM01](CAM01.md).

## Implementation boundary

Convert coverage into camera positions using projected face and hand bounds, safe areas and background extent. Limit pan speed and zoom.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Test a tall and a short actor, moving subjects and a narrow set. Report the first clipped frame and widen or flag an impossible shot.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
