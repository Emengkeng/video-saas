# ART02 — Generate a character from a template

Status — planned. Requires [ART01](ART01.md).

## Implementation boundary

Build a deterministic generator for approved profile templates using palette, proportions and seed. Emit plain data consumed by trusted drawing code.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

A fixed seed and specification reproduce one hash. Changing only color preserves bone IDs. Reject executable or externally linked markup.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
