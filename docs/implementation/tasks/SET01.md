# SET01 — Build layered sets and functional props

Status — planned. Requires [T10](T10.md).

## Implementation boundary

Import approved background plates, ground curves, depth layers, doorway pivots, grip points, cup rim, seat and tabletop sockets. Freeze the set revision.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Check valid anchors and depth order across two camera positions. Reject a missing hinge, off-stage seat or unsupported surface.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
