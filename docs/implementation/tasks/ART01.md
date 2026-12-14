# ART01 — Define a reusable character specification

Status — planned. Requires [T10](T10.md).

## Implementation boundary

Describe body template, proportion limits, palette, identifiers, handedness, expression slots, approved views and source rights in data. Use two owned or approved fixtures.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Round-trip both characters. Reject missing provenance, conflicting slots, external resource references and out-of-range proportions.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
