# ACT02 — Plan paths and body transitions

Status — planned. Requires [ACT01](ACT01.md).

## Implementation boundary

Resolve walk, run, turn, sit and stand against walkable bands, obstacles, a seat socket and reserved positions. Blend between clips.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Repeat A2 with two heights. Reject an occupied chair and blocked path. Verify that standing releases the seat and report foot drift.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
