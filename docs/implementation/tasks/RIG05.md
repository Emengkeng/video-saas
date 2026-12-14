# RIG05 — Bind expressions and speech shapes

Status — planned. Requires [RIG04](RIG04.md), [PLAN03](PLAN03.md).

## Implementation boundary

Map lids, pupils, brows, jaw and Rhubarb shapes to supported slots. Define precedence between mood, blink and speech.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Acceptance evidence

Render a smile during speech, a blink and a closed-mouth pause. Check each supported cue and reject a missing required mouth slot.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
