# ACT08 — Recover interrupted action sequences

Status — planned. Requires [SET03](SET03.md), [ACT07](ACT07.md).

## Implementation boundary

Snapshot active tracks, body pose, locks and committed state. Define cancellation and compensation on both sides of irreversible markers. Bound replanning.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Interrupt a seated move, a give and an open door. Compare resumed output to uninterrupted replay. Verify no stale reservations or repeated transfers.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
