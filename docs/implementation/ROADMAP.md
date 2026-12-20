# Implementation roadmap

## P01 · Complete — local assembly

Go, Redis Streams, Toonflow timeline adaptation and FFmpeg. See [handoff](HANDOFF.md) for exercised behavior.

## P01b · Complete — directed assembly

[Three local workers](../architecture/ENGINES.md) process approved inputs. P02 persists stage checkpoints and immutable revisions for both modes.

## P02 · Complete — authenticated production jobs

The [API contract](../../contracts/PRODUCTIONS.md) covers approval, tenant-scoped requests, status, output, embedded outbox and recovery. Tests use a disposable replica set and real workers.

## P03 · Complete — series and story planning

[Versioned series and shot plans](../../contracts/STORYBOARDS.md) support review, approval and edits. OpenAI planning, fal video and ElevenLabs speech use opt-in adapters. Live generation remains unverified.

## P04 · Complete — cost ledger and managed generation

See the [generation contract](../../contracts/GENERATION.md) and local test evidence in the [handoff](HANDOFF.md). Integrate shot execution into the authenticated Go pipeline. Quote integer units and reserve before any billable call. Make provider operation records durable across media loss. Reconcile uncertain submissions before retry, settle once and release unused credits. Test provider failures, duplicate completions and hard spending caps without external credentials. Keep live providers disabled by default.

## Next milestones

| ID | Deliverable | Evidence required |
| --- | --- | --- |
| P05 (complete) | Quick Create and Studio in React/Vite | Review script, revise cast, approve price, follow progress, regenerate one shot and download |
| P06 (selected) | Automated dialogue production, lip-sync provider, captions and chapter assembly | Review a 10-minute original pilot for continuity, sync, usable footage cost and recovery |
| P07 | Long-form production | Validate 30 and 60 minutes, multiple episodes, rights, storage quotas, cleanup, access controls and deployment rollback |

Run an actual paid pilot only with an approved ceiling. Price the service from measured costs including retakes. Release claims must match reviewed outputs.
