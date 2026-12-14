# SHOW04 — Review cast changes and revoked assets

Status — planned. Requires [SHOW01](SHOW01.md).

## Implementation boundary

Expose version comparisons, impacted scenes and consent restrictions in the existing series UI. Preserve dependency tombstones.

## Starting points

Inspect apps/saas/backend/internal/production (planned), apps/saas/frontend/src/pages/app and services/animation/test-scenes/F.char. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, S01.

## Design review

Read the [frontend workflow](../../design/README.md) before design and attach [review evidence](../../design/EVIDENCE.md). Compare revisions on desktop and phone. Identify affected scenes in text. Verify revoked previews stay hidden and a viewer cannot submit edits.

## Acceptance evidence

Revoke a voice and block new renders and cached delivery where required. Show affected scenes and reject edits by a viewer role.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
