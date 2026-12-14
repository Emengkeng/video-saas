# RIG06 — Bind outfits and secondary motion

Status — planned. Requires [RIG04](RIG04.md).

## Implementation boundary

Attach wardrobe, hair and accessories to stable bones with explicit near and far draw order. Reset or restore secondary movement on seek.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Render two outfits through a turn and a seated pose. Check that asymmetric details stay on the correct side and a missing sleeve fails validation.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
