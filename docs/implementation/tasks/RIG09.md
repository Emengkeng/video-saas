# RIG09 — Check non-human template compatibility

Status — planned. Requires [RIG08](RIG08.md).

## Implementation boundary

Exercise a bird or quadruped fixture using the existing puppet catalogue. Define species-specific support points and allowed actions.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Demonstrate one supported locomotion clip or document an unsupported template. Reject human-only grip actions on a handless character.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
