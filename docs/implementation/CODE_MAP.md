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
| Existing scene engine | services/vimax/pipelines/script2video_pipeline.py, Script2VideoPipeline | Extract scene/shot operations, validated cache and bounded execution; T06/T09 |
| Existing global references | services/vimax/pipelines/idea2video_pipeline.py | Reuse cast/portrait registry across scenes; T10 |
| Novel scene outputs | services/vimax/pipelines/novel2movie_pipeline.py | Explicit scene output manifest and whole-episode assembly; T12 |
| Provider creation/polling | services/vimax/tools/video_generator_*.py | Persist task receipts and uncertain submission states; T07/T13 |
| Provider selection | services/vimax/agent_runtime/vimax_adapters.py | Remove narrow automatic selection where needed; use approved explicit routing; T13 |
| Config factory | services/vimax/tools/render_backend.py | Keep server-owned config; no customer-provided class imports |
| Engine adapter | services/production-worker (planned) | Validate versioned request/result; run isolated, bounded Python jobs; T06 |
| Narration / illustrated mode | services/vimax (planned mode modules) | Reuse planned scenes and reference images; add deterministic composition and explicit voice tracks; T11 |

Do not rename all adopted packages before the baseline is reproducible. Change only task-related files. Every Go model change also updates MongoDB schema/indexes and validation tests. Source line numbers in old audits may move; locate current functions first.
