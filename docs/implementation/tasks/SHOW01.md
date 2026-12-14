# SHOW01 — Version the series bible

Status — planned. Requires [T09](T09.md).

## Implementation boundary

Persist tenant-scoped character, voice, wardrobe, set and prop revisions with a frozen episode reference. Update Go validation, MongoDB schema and indexes together.

## Starting points

Inspect apps/saas/backend/internal/production (planned), apps/saas/frontend/src/pages/app and services/animation/test-scenes/F.char. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, S01.

## Acceptance evidence

Publish a revised costume and voice. Confirm an older episode resolves its original versions. Reject another tenant and invalid references.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
