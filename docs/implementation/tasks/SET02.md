# SET02 — Drive the door from an interaction

Status — planned. Requires [SET01](SET01.md), [ACT05](ACT05.md).

## Implementation boundary

Replace the E2 timer with approach, handle contact, hinge change, clearance and release. Store the resulting fixture state.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

No actor means no opening. Test a locked door, missed handle, cancellation and reentry from the next shot.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
