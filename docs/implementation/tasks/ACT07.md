# ACT07 — Branch a choreographed reaction on contact

Status — planned. Requires [ACT04](ACT04.md), [ACT02](ACT02.md).

## Implementation boundary

Use the rehearsal fixture to select block, dodge, contact reaction, fall and recovery from recorded contact outcomes and available landing space.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Compare blocked, avoided and successful contacts. A miss must not trigger a fall. Seek backwards and verify one replayed reaction per contact.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
