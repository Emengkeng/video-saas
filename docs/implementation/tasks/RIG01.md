# RIG01 — Segment artwork into named layers

Status — planned. Requires [ART03](ART03.md).

## Implementation boundary

Evaluate an existing local segmentation tool on two approved characters. Normalize masks for head, torso, near and far limbs and clothes. Support layered input as a fallback.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Compare against hand-labeled masks and record overlap scores, missing regions and correction time. Route merged limbs and hidden anatomy to review.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
