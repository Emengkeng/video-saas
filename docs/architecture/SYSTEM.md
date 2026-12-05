# System architecture

## Existing and planned components

| Component | Location | Status / responsibility |
| --- | --- | --- |
| Business server | apps/saas/backend | Adopted Go application; auth, tenants, Stripe, plans, credit buckets and admin exist |
| Customer/admin UI | apps/saas/frontend | Adopted React/Vite; production screens planned |
| Generation engine | services/vimax | Adopted Python; planning, references, images, video and assembly exist |
| Job consumer | apps/saas/backend/cmd/production-worker | Planned Go process using an existing queue library |
| Render adapter | services/production-worker | Planned private Python process / child container |
| Business truth | MongoDB replica set | Existing application data; planned projects, reservations, operation state and outbox |
| Queue transport | Redis + Asynq | Planned dependency, not yet installed; durable queue delivery is at least once |
| Assets | Private S3-compatible storage, initially R2 | Planned validated assets, manifests and checkpoints |

Redis is justified here by reusing Asynq rather than writing our own queue. MongoDB remains authoritative. Pin a compatible Asynq/Redis version in T05 and review deployment licenses; no queue implementation has been imported yet. Reference: https://github.com/hibiken/asynq

```mermaid
flowchart TD
  UI["React production UI"] --> API["LastSaaS Go API"]
  API --> DB["MongoDB: ledger and product state"]
  DB --> OUT["Transactional outbox"]
  OUT --> Q["Redis / Asynq"]
  Q --> GO["Go job consumer"]
  GO --> PY["Isolated Python adapter"]
  PY --> V["ViMax engine"]
  V --> P["Approved AI provider"]
  PY --> S["Private assets and manifests"]
  GO --> DB
  S --> API
```

## Request lifecycle

Authorize tenant -> validate source and limits -> create immutable plan version -> compute server-side quote -> explicit customer approval -> reserve credits and write job/outbox in one short Mongo transaction -> enqueue reference -> consumer claims current lease/fencing token -> isolated adapter executes -> validate/upload output -> atomically publish asset, settle reservation and advance operation.

Never hold a database transaction across a provider/network operation. An outbox retry may enqueue twice; consumer idempotency must tolerate it. Worker claims require a version/lease condition. Late callbacks/results from old attempts are recorded but cannot overwrite current accepted output.

Keep product handlers in the existing Go server; do not build a second auth or billing backend. Workers obtain short-lived scoped credentials, never the customer's JWT or broad database/cloud admin credentials. Browser traffic never reaches ViMax's Web/MCP interfaces directly.

One active render owns its writable workspace. Stable container mount paths preserve existing absolute artifact references. Multiple scenes may run independently only after dependency/reference constraints are satisfied. Scene assembly is distinct from whole-episode assembly.

The initial adapter can invoke existing pipeline classes. Expose structured scene operations as the engine is refactored; do not require an LLM to decide whether to charge or launch a job. Asynq is Go-only; the Go consumer supervises the Python adapter and reconciles durable state.
