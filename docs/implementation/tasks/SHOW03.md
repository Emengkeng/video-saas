# SHOW03 — Separate story facts from character knowledge

Status — planned. Requires [SHOW02](SHOW02.md).

## Implementation boundary

Track who learned a fact, when it became known and which episode revision introduced it. Retrieve only facts available at the planned beat.

## Starting points

Inspect apps/saas/backend/internal/production (planned), apps/saas/frontend/src/pages/app and services/animation/test-scenes/F.char. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, S01.

## Acceptance evidence

Test a private conversation and later reveal. The absent character must not know the secret early. An alternate edit cannot mutate the released timeline.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
