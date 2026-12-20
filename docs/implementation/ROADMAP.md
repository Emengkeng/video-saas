# Implementation roadmap

## P01 · Complete — local assembly

Go, Redis Streams, Toonflow timeline adaptation and FFmpeg. See [handoff](HANDOFF.md) for exercised behavior.

## P01b · Complete — directed assembly

[Three local workers](../architecture/ENGINES.md) process approved inputs. P02 should persist stage checkpoints and immutable revisions for both modes.

## P02 · Selected — authenticated production jobs

Implement in apps/saas/backend. Reuse LastSaaS auth and tenant membership. Add a MongoDB job record, validation, indexes and migration, immutable input revisions and transactional outbox. Start with preapproved internal assets and free assembly. Define POST /api/productions and GET /api/productions/{id}. Return 202 for accepted work. Make idempotency tenant-scoped, fail on payload conflict and deny cross-tenant lookups. Deliver outbox records through the existing submit contract, consume results idempotently and expose queued, running, completed and failed states with authorized output access.

Test multiple tenants, duplicate submission, missing media, lost Redis data, restart between database commit and publish, repeated completion and output access after revocation. Use a disposable MongoDB replica set. Keep paid generation disabled.

## Later milestones

| ID | Deliverable | Evidence required |
| --- | --- | --- |
| P03 | Series and cast references, Toonflow storyboards and ViMax script analysis, direction and shot planning | Script produces a reviewable shot plan with stable asset revisions |
| P04 | Cost ledger and first generation provider with ViMax shot execution | Quote, reserve, submit, reconcile uncertain outcomes, settle once, refund unused credits in test mode |
| P05 | Quick Create and Studio in React/Vite | Review script, revise cast, approve price, follow progress, regenerate one shot and download |
| P06 | AIDrama voice synthesis, lip-sync provider, captions and chapter assembly | Review a 10-minute original pilot for continuity, sync, usable footage cost and recovery |
| P07 | Long-form production | Validate 30 and 60 minutes, multiple episodes, rights, storage quotas, cleanup, access controls and deployment rollback |

Run an actual paid pilot only with an approved ceiling. Price the service from measured costs including retakes. Release claims must match reviewed outputs.
