# Video SaaS

A source-based starting repository for illustrated stories, full-motion videos and recurring series, eventually supporting episodes up to 50 minutes.

**Start with [docs/START_HERE.md](docs/START_HERE.md).** For AI-assisted work, use [docs/ai/IMPLEMENT_ONE_TASK.md](docs/ai/IMPLEMENT_ONE_TASK.md).

## What is included now

- `apps/saas/`: actual LastSaaS Go backend and React/Vite frontend source.
- `services/vimax/`: actual ViMax Python engine, UI, tests and configuration examples.
- Architecture, code-change map, product decisions, credit/recovery rules and edge-case acceptance matrix.
- Ordered implementation tasks, AI handoff templates, proposed versioned worker contracts and offline repository checks.

**This is a prepared development baseline, not an integrated or deployed video SaaS.** Accounts and billing exist in the adopted application; video-product integration is planned. Tasks are not marked complete just because the source and documentation are present.

## Adopt rather than rebuild

Keep the Go/React/MongoDB foundation. Modify the adopted application and video engine when useful. We do not maintain upstream API compatibility, automated merges or submodules. Keep license notices and source provenance. Re-evaluate dependencies and security updates on our own schedule.

| Folder | Responsibility |
| --- | --- |
| `apps/saas/backend` | Accounts, tenants, payment/credits, product API and planned Go job consumer |
| `apps/saas/frontend` | Existing account/admin screens plus planned production UI |
| `services/vimax` | Adopted engine; extend scene rendering and provider recovery |
| `services/production-worker` | Planned private Python adapter contract; no server implementation yet |
| `contracts` | Proposed request/result schemas; not active endpoints |
| `docs/implementation/tasks` | One bounded task per implementation turn |
| `provenance` | Original commits and per-file source hashes |
| `scripts` | Offline verification and clean distribution packaging |

## First action

Give the AI the prompt in [docs/ai/IMPLEMENT_ONE_TASK.md](docs/ai/IMPLEMENT_ONE_TASK.md), selecting **T00** from [the roadmap](docs/implementation/ROADMAP.md). T00 establishes a runnable local baseline; billing correctness precedes paid generation.

## Offline checks

```bash
python3 scripts/verify_repo.py
python3 scripts/check_contracts.py
```

These verify documentation, task dependencies, adopted-source integrity, credential hygiene and sample contracts. They do not prove that LastSaaS builds or that a live provider works. See [testing](docs/testing/STRATEGY.md) for the separate runtime gates.

## Upload later

Unzip this folder, initialize your own Git repository, select the license for original additions, and push to your own remote. The user selected https://github.com/Emengkeng/video-saas as the GitHub destination. No deployment was performed. Do not upload local credentials, generated videos or runtime workspaces.

See [source ownership](docs/decisions/001-source-ownership.md), [known baseline issues](docs/audits/BASELINE.md), [deployment status](deploy.md), and [licenses](THIRD_PARTY_NOTICES.md).
