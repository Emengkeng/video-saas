# SHOW02 — Carry world state between scenes

Status — planned. Requires [SHOW01](SHOW01.md).

## Implementation boundary

Store position, costume, location, prop owner, support and door state in canonical entry and exit snapshots. Detect conflicting scene inputs.

## Starting points

Inspect apps/saas/backend/internal/production (planned), apps/saas/frontend/src/pages/app and services/animation/test-scenes/F.char. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) K01–K04, S01.

## Acceptance evidence

Compile a give, departure and return. Render in reverse order using frozen snapshots. Verify no duplicate prop or reset door and reject contradictory entry state.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
