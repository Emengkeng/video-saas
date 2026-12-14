# PLAN01 — Break a brief into screenplay scenes

Status — planned. Requires [T06](T06.md).

## Implementation boundary

Define a director interface and deterministic fixture implementation. Turn an approved brief into ordered scene goals, lines, locations and duration budgets.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Replay one brief twice. Require stable IDs and order. Reject missing goals, duplicate speakers for one line and a total over budget.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
