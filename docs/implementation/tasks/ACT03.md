# ACT03 — Compose expressions, gestures and movement

Status — planned. Requires [ACT01](ACT01.md).

## Implementation boundary

Allow gaze, mouth, upper-body gestures and locomotion to share a timeline. Apply explicit priorities and blend windows.

## Starting points

Inspect services/animation/test-scenes, vendor/char/actions and vendor/char/src/{stage,perform,rig}.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, K03.

## Acceptance evidence

Walk while speaking and looking at a partner. Keep an occupied hand attached. Test interruption, overlapping exclusive gestures and return to idle.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
