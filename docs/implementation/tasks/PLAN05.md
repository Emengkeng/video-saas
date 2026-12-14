# PLAN05 — Validate model-generated plans offline

Status — planned. Requires [PLAN04](PLAN04.md).

## Implementation boundary

Add a provider-neutral structured output adapter using recorded replies. Keep the catalogue, tenant scope and budget outside model control. Store the accepted plan for replay.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Feed malformed JSON, unsupported verbs, prompt instructions embedded in dialogue and a valid reply. Confirm bounded retries, zero network calls and deterministic replay of the accepted result.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
