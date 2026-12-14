# ART03 — Import generated artwork and turnaround sheets

Status — planned. Requires [ART01](ART01.md).

## Implementation boundary

Accept a recorded image-provider result or local approved sheet with source, model, rights and separate view labels. Keep the provider disabled by default.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Reject absent permission, ambiguous views, oversized media and mislabeled orientation. Show missing back or three-quarter views as missing.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
