# RIG02 — Propose joints and bone hierarchy

Status — planned. Requires [RIG01](RIG01.md).

## Implementation boundary

Use layer landmarks and an evaluated rigging helper to propose pivots, parent links, bend directions and confidence. Keep author corrections separately.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Compare joint error against approved landmarks normalized by head size. Reject cycles, swapped sides and impossible lengths. Low confidence cannot auto-publish.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
