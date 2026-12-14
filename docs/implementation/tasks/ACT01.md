# ACT01 — Register reusable action contracts

Status — planned. Requires [T10](T10.md).

## Implementation boundary

Describe roles, prerequisites, exclusive channels, timing markers, required anchors, outcomes and cancellation windows. Bind existing clips by trusted ID.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Validate walk, sit, speak, give and recover entries. Reject a missing anchor, cyclic recipe or unknown clip before scheduling.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
