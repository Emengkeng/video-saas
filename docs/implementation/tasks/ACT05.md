# ACT05 — Synchronize two-person motions

Status — planned. Requires [ACT02](ACT02.md), [ACT03](ACT03.md), [ACT04](ACT04.md).

## Implementation boundary

Align approach, turn, reach, contact, hold and release for handshake and hug using partner targets and bounded IK.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Test mismatched heights, opposite facing and one unreachable hand. Measure contact error and prevent starting half of a pair after cancellation.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
