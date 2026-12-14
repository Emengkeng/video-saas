# SET03 — Compose the drinking sequence

Status — planned. Requires [SET02](SET02.md), [ACT06](ACT06.md).

## Implementation boundary

Build a reusable recipe for entering, picking up a cup, moving its rim to the mouth, tilting, returning upright and placing it on a free table socket. Remove the visual drop offset.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Run E2 twice from different starting marks. Reacquire the cup from its saved tabletop position. Reject an occupied socket without losing the prop.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
