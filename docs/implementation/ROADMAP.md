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
| P08 (local implementation complete) | Versioned Story Bible in Go | Tenant isolation, immutable reference snapshots, legacy reads and scoped prompts |
| P09 (local implementation complete) | Automatic casting | Reviewable suggestions, named and unnamed roles, groups, speech and scene membership |
| P10 (local implementation complete) | Visual library and character editor | Pick a portrait, customize, save, reopen and reuse a character |
| P11 (local implementation complete) | Story world and visual style | Multiple locations, periods and languages without inferring ethnicity from geography |
| P12 (local implementation complete) | Family relationships and variations | Adoption, twins, flashbacks and age variants keep stable identities |
| P13 (local implementation complete) | Locations, objects and wardrobe | Version interiors, track ownership and costume changes |
| P14 (local implementation complete) | Timeline and character knowledge | Separate story time, screen order and what each person knows |
| P15 (local implementation complete) | Continuity review | Explain a conflict, propose a fix, preserve approved work |
| P16 (local implementation complete) | Digital actors | Reuse likeness independently of a role with rights and consent records |
| P17 (local implementation complete) | Guided creation and automatic setup | One review path, editable defaults, clear estimates and confirmation |
| P18 (local implementation complete) | Integrated simulation | Multi-episode fixtures, recovery, approvals and spending boundaries |
| P19 (selected) | Real generation, quality and costs | Approved ceiling, invoices and accepted-footage review |
| P20 | Payments, production readiness and launch | Regional billing, refunds, margin including retakes, security review, quotas, monitoring, staging restore and rollback, abuse controls and release approval |

## Delivery order

Batch 1 covers P08–P10. Batch 2 covers P11–P13. Batch 3 covers P14–P16. Batch 4 covers P17–P18. Batch 5 covers P19–P20. The old P08 pilot moves to P19. The old billing and release gates remain mandatory at P20. See the [Story Bible design](../architecture/BIBLE.md).

## P19 acceptance

Start with 30 seconds to verify each provider contract. Review voice, acting and lip movement at one minute. Check cross-scene identity at five minutes. Review an original 10-minute story, then 30 and 60 minutes and multiple episodes. Measure retries and cost per usable minute at each stage. Keep commercial distribution and production deployment blocked until rights, operating limits and release evidence have been reviewed. Obtain approval before incurring charges.
