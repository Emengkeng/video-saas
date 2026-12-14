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
| Customer UI | apps/saas/frontend/src/App.tsx and pages/app | Reuse layout/contexts; add production workspace incrementally; T08/T09 |
| Admin UI | apps/saas/frontend/src/pages/admin | Add cost/operation/reconciliation views after actual services exist; T14 |
| Product domain | apps/saas/backend/internal/production (planned) | Models, authorization, quote and operation services; T03 |
| Credit service | apps/saas/backend/internal/credits (planned) | Grants, reservations, immutable ledger and migration; T02A-T02D |
| Durable dispatch | apps/saas/backend/internal/jobs and cmd/production-worker (planned) | Asynq adapter, outbox dispatcher, reconciler; T05 |
| Local runtime | services/animation/scripts/runtime.cjs and render.cjs | Pinned CharAI, SVG sampling and Sharp raster |
| Authoring | services/animation/proof-of-concept/compile.py | A01 replaces trusted action strings at the public boundary |
| Speech and timing | services/animation/scripts/audio.py and proof-of-concept/cues.json | Explicit takes and mouth timing |
| Output validation | services/animation/scripts/probe.py and verify.cjs | Check frame count, audio, ownership and replay |
| Private adapter | services/production-worker | T06 isolated execution from v2 manifests |
| World state | planned show registry | T10 lock show versions, item ownership and selective invalidation |

Keep Go model validation, indexes, migrations and MongoDB schemas in sync. Never import the historical engine as a default backend.
