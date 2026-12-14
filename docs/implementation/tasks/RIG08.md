# RIG08 — Retarget motion across body proportions

Status — planned. Requires [RIG04](RIG04.md).

## Implementation boundary

Map semantic joints, scale stride, solve reach and preserve contact markers across two approved body sizes.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Compare planted foot displacement and wrist-to-target error in walking, sitting and reaching. Flag missing hands or unreachable targets.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
