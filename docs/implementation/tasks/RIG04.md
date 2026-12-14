# RIG04 — Adapt approved rigs to the renderer

Status — planned. Requires [RIG03](RIG03.md), [ART02](ART02.md).

## Implementation boundary

Map supported attachments and semantic bones into trusted CharAI skin data. Report any unsupported mesh, view or deformation explicitly. Keep the import tool offline.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Render neutral and bent poses for both body types. Compare with source silhouettes and report losses. If a mesh cannot be represented, reject it or require approval of a baked alternative.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
