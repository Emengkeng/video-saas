# BEAT02 — Resolve roles and supported actions

Status — planned. Requires [BEAT01](BEAT01.md).

## Implementation boundary

Resolve references against a frozen local catalogue of actors, marks, voices, grips and abilities. Bind the speaker and receiver by stable ID.

## Starting points

Inspect services/animation/proof-of-concept/story.json, proof-of-concept/compile.py and scripts/verify.cjs. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04.

## Acceptance evidence

Shuffle cast order and compare bindings. Reject a missing take, an unknown actor, a self-transfer and an action requiring an absent grip.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
