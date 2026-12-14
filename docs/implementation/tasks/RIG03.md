# RIG03 — Generate deformable meshes and skin weights

Status — planned. Requires [RIG02](RIG02.md).

## Implementation boundary

Triangulate flexible parts and normalize joint influence. Preserve rigid eyes, mouth plates and accessories. Reuse existing mesh routines where compatible.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Check weight sums, missing vertices and degenerate triangles. Inspect elbow and knee extremes for tears, inverted faces and detached clothing.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
