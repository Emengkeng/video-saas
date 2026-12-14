# ART04 — Approve and publish a reusable character kit

Status — planned. Requires [RIG05](RIG05.md), [RIG06](RIG06.md), [RIG07](RIG07.md), [RIG09](RIG09.md).

## Implementation boundary

Build a review sheet for supported poses, expressions and outfits. Store source, corrected rig, capability limits, approval and version hashes.

## Starting points

Inspect services/animation/vendor/char/skins, vendor/char/src/rig.js and vendor/char/src/speech.js, and the planned offline asset importer. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/05-character-generation-and-rigging.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, D01, D04.

## Design review

Read the [frontend workflow](../../design/README.md) before design and attach [review evidence](../../design/EVIDENCE.md). On the review sheet show pose, outfit, version, missing slots and rights blockers in text. Apply browser checks only if this task includes an interactive screen.

## Acceptance evidence

Reopen a kit in another episode without rebuilding its art. Modifying a joint creates a new revision. Missing rights or unresolved required slots block release.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
