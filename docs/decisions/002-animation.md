# Decision 002 — adopt deterministic 2D animation

14 December 2026. Supersedes decision 001 for the active engine. Retain LastSaaS, tenant and credit rules, immutable approvals, retry semantics, asset validation and the task-based development workflow.

Choose CharAI because the local film demonstrated timed movement, pair choreography, dialogue and camera cuts with no paid video service. Use the existing Node runtime and FFmpeg. Keep animeStudio as a separately evaluated alternative if multi-view staging becomes essential. No second runtime in the default pipeline.

The previous ViMax snapshot is preserved under archive/vimax for reference and attribution. Its provider configurations are inactive. v1 worker drafts remain readable but are not submitted as v2. There are no deployed jobs to migrate in this scaffold.

The standalone research considered PostgreSQL. The adopted application already has MongoDB models, billing and tenant enforcement. Retain this storage boundary unless a later decision explicitly authorizes migration.
