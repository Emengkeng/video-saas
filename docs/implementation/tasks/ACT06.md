# ACT06 — Attach, transfer and release objects

Status — planned. Requires [ACT05](ACT05.md).

## Implementation boundary

Represent each prop once. Resolve pickup, carry, give and drop against grip and support anchors. Reconcile visual grips with the single ownership event.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Repeat C with cancellation before and after transfer. Verify one visible item, one authoritative holder or support and correct later pickup at its new position.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
