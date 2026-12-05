# Start here

## Current state

This repository assembles two source snapshots and a development plan. The product integration is **not implemented**. Read [PROJECT_STATE.json](../PROJECT_STATE.json) for machine-readable status, [the roadmap](implementation/ROADMAP.md) for ordering, and [baseline findings](audits/BASELINE.md) before editing.

## Approved direction

1. Adopt LastSaaS as our application, preserving its Go backend, React/Vite frontend and MongoDB data layer.
2. Adopt and edit ViMax as our engine. No ongoing upstream merge/compatibility commitment.
3. Offer illustrated/narrated and continuous full-motion production as different modes and tariffs.
4. Support projects, episodes and series with versioned character/voice/location references.
5. Preserve validated work when credits run out; top-up resumes only missing authorized operations.
6. Reach 50-minute episodes through measured duration gates, not an untested setting.

## Where to begin

**T00: reproduce the baseline.** Do not begin with a 50-minute render, new UI redesign or paid provider integration. Establish that the adopted SaaS can build, auth works in an isolated test instance, a replica-set MongoDB transaction works, and the original engine has a reproducible test environment.

Then correct existing billing webhook recovery (T01), implement the production credit lifecycle (T02A-T02D), and define product records before connecting engine jobs.

## Reading map

| Question | Read |
| --- | --- |
| What are we building? | [Product](product/PRODUCT.md) |
| How do pieces connect? | [Architecture](architecture/SYSTEM.md) |
| Which files change? | [Code map](implementation/CODE_MAP.md) |
| What do I implement next? | [Roadmap](implementation/ROADMAP.md) |
| How are credits protected? | [Credits](specifications/CREDITS.md) |
| How do jobs pause/resume? | [Job state](specifications/JOBS.md) |
| How is consistency preserved? | [Series](specifications/SERIES.md) |
| Which edge cases must pass? | [Acceptance matrix](testing/EDGE_CASES.md) |
| How do I prompt an AI? | [One-task prompt](ai/IMPLEMENT_ONE_TASK.md) |
| How do I continue after a long break? | [Handoff](implementation/HANDOFF.md) |

## Evidence boundaries

Existing source features are not automatically production-certified. No real billing, paid generation, deployment or 50-minute benchmark was run while preparing this repository. Earlier cost estimates are scenario inputs, not prices or product guarantees. No Agnes source scripts or credentials are bundled; useful recovery ideas are documented in the audit.
