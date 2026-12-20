# Implementation roadmap

## P01 · Complete — local assembly

Go, Redis Streams, Toonflow timeline adaptation and FFmpeg. See [handoff](HANDOFF.md) for exercised behavior.

## P01b · Complete — directed assembly

[Three local workers](../architecture/ENGINES.md) process approved inputs. P02 persists stage checkpoints and immutable revisions for both modes.

## P02 · Complete — authenticated production jobs

The [API contract](../../contracts/PRODUCTIONS.md) covers approval, tenant-scoped requests, status, output, embedded outbox and recovery. Tests use a disposable replica set and real workers.

## P03 · Selected — series and story planning

Add versioned series, cast, voice references and settings. Turn an original script into a reviewable shot plan through Toonflow and ViMax adapters. Link shots to approved asset revisions, preserve previous edits and test tenant boundaries. Keep real provider calls disabled by default.

## Later milestones

| ID | Deliverable | Evidence required |
| --- | --- | --- |
| P04 | Cost ledger and first generation provider with ViMax shot execution | Quote, reserve, submit, reconcile uncertain outcomes, settle once, refund unused credits in test mode |
| P05 | Quick Create and Studio in React/Vite | Review script, revise cast, approve price, follow progress, regenerate one shot and download |
| P06 | AIDrama voice synthesis, lip-sync provider, captions and chapter assembly | Review a 10-minute original pilot for continuity, sync, usable footage cost and recovery |
| P07 | Long-form production | Validate 30 and 60 minutes, multiple episodes, rights, storage quotas, cleanup, access controls and deployment rollback |

Run an actual paid pilot only with an approved ceiling. Price the service from measured costs including retakes. Release claims must match reviewed outputs.
