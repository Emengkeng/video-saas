# ACT04 — Detect timed contact and reactions

Status — planned. Requires [ACT01](ACT01.md).

## Implementation boundary

Use fixed-tick swept contact checks between approved body anchors. Emit a stable contact ID, contact time and outcome for replay.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Test a clean touch, near miss and crossing between ticks. One sustained contact emits one event, and changing playback FPS preserves the outcome.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
