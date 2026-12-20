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
| P06 (engineering complete) | Automated dialogue, lip-sync routing, captions and explicit chapter edits | [Simulation results](LONGFORM.md) and [screens](../design/P06-P07.md) |
| P07 (engineering complete) | Up to 60 minutes, episode identity, rights checks, export quota, cleanup, access controls, recovery and rollback controls | [Local 10/30/60-minute timing and failure tests](LONGFORM.md) |
| P08 (selected) | Real provider trials, output quality and cost optimization | Approved ceiling, real invoices and accepted-footage review |
| P09 | Plans, payments and profitability | Verify LastSaaS billing, refunds, regional payment support, credit pricing and margins including retakes |
| P10 | Security, infrastructure, monitoring and launch | Staging restore and rollback drill, media isolation, quotas for source media, alerting, abuse prevention and release review |

## P08 acceptance

Start with 30 seconds to verify each provider contract. Review voice, acting and lip movement at one minute. Check cross-scene identity at five minutes. Review an original 10-minute story, then 30 and 60 minutes and multiple episodes. Measure retries and cost per usable minute at each stage. Keep commercial distribution and production deployment blocked until rights, operating limits and release evidence have been reviewed. Obtain approval before incurring charges.
