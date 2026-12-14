# PLAN04 — Choose actions and handle unsupported intent

Status — planned. Requires [PLAN03](PLAN03.md).

## Implementation boundary

Map scene intentions onto catalogue verbs and beat prerequisites. Bound repair attempts and return a review item with the unresolved action.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Test one successful substitution with explicit approval, an impossible grip and a repeating invalid plan. Stop at the configured limit. Never replace a required transfer with idle.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
