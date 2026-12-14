# RIG07 — Evaluate front and three-quarter views

Status — planned. Requires [RIG05](RIG05.md), [RIG06](RIG06.md).

## Implementation boundary

Run a bounded feasibility test for alternate view rigs and pivot alignment. Record whether approved view swaps work with the profile runtime.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Compare face position and outfit identity before and after a turn. If unsupported, publish a profile-only capability decision and reject unavailable angles.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
