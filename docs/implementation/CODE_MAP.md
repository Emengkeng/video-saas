# Code change map

All paths below are relative to repository root. Existing files were inspected; directories marked planned do not yet contain implementation.

| Concern | Existing entry point | Required change / task |
| --- | --- | --- |
| Server routes / wiring | apps/saas/backend/cmd/server/main.go | Mount tenant-scoped product handlers; register services; T03/T08 |
| Tenant and plan guards | apps/saas/backend/internal/middleware/tenant.go | Reuse membership checks; combine entitlement + credit authorization; T03 |
| Usage deduction | apps/saas/backend/internal/api/handlers/usage.go, RecordUsage | Replace production charging with reservation service; leave compatibility documented; T02B/T02C |
| Credit storage | apps/saas/backend/internal/models/tenant.go | Migrate existing subscription/purchased balances into tracked grants without double credit; T02A/T02D |
| Payment recovery | apps/saas/backend/internal/api/handlers/webhook.go, HandleWebhook / handleCheckoutCompleted | Crash-safe event claims and idempotent grants; T01 |
| Plan limits | apps/saas/backend/internal/models/plan.go | Reuse entitlements; add production-mode/duration/concurrency limits through validated settings; T03 |
| Schema / indexes | apps/saas/backend/internal/db/schema.go and mongodb.go | Add schemas, tenant-scoped indexes, unique operation/grant keys with each model change |
| Purchase event | apps/saas/backend/internal/events/emitter.go, EventCreditsPurchased | Transactional resume intent; no reliance on in-memory webhook delivery; T09 |
| Customer UI | apps/saas/frontend/src/App.tsx and pages/app | Reuse layout/contexts; see [screen ownership](FRONTEND.md) for UI01–UI20 and T08/T09 integration |
| Admin UI | apps/saas/frontend/src/pages/admin | Add cost/operation/reconciliation views after actual services exist; T14 |
| Product domain | apps/saas/backend/internal/production (planned) | Models, authorization, quote and operation services; T03 |
| Credit service | apps/saas/backend/internal/credits (planned) | Grants, reservations, immutable ledger and migration; T02A-T02D |
| Durable dispatch | apps/saas/backend/internal/jobs and cmd/production-worker (planned) | Asynq adapter, outbox dispatcher, reconciler; T05 |
| Local runtime | services/animation/scripts/runtime.cjs and render.cjs | Pinned CharAI, SVG sampling and Sharp raster |
| Authoring | services/animation/proof-of-concept/compile.py | BEAT01–BEAT05 define the restricted compiler. A01 verifies the local pilot |
| Speech and timing | services/animation/scripts/audio.py and proof-of-concept/cues.json | Explicit takes and mouth timing |
| Output validation | services/animation/scripts/probe.py and verify.cjs | Check frame count, audio, ownership and replay |
| Private adapter | services/production-worker | T06 isolated execution from v2 manifests |
| World state | planned show registry | T10 lock show versions, item ownership and selective invalidation |

Keep Go model validation, indexes, migrations and MongoDB schemas in sync. Never import the historical engine as a default backend.

## Animation task groups

| IDs | Starting area | Output |
| --- | --- | --- |
| BEAT01–05, A01 | services/animation/proof-of-concept and scripts | Typed beats, role validation, schedules, trusted compilation and ownership |
| WORK01–03, T06 | contracts and services/production-worker | Leased scene execution with validated results |
| PLAN01–05, CAM01–03, T07 | Story, takes and B/F/G fixtures | Cast, dialogue, shots, camera motion and offline director |
| SHOW01–04, T10 | Tenant application and series specification | Immutable bible, world snapshots, character knowledge and consent |
| ART01–04, RIG01–09 | Approved art, skins, skeleton and speech mappings | Reusable kits with measured import limits |
| ACT01–08, SET01–03, T11 | Action catalogue and A2/C/D/E2 fixtures | Coordinated actions, environmental state and recovery |
| QA01–03, EDIT01–02, T13A–B | Review checks and shot manifests | Defects, dependencies and selective rebuilds |
| CUT01–02, RUN05/15/30, T12 | Assembly and probe scripts | Bounded export and duration evidence |
| COST01–02, T13C | Benchmarks and operation records | Cost per accepted minute and measured throughput |
