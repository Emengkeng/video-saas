# Baseline audit and known issues

Source commits and hashes: provenance/source-manifest.json. No paid generation, live Stripe transaction, application build, load test or 50-minute benchmark was performed during repository preparation. Offline scaffold/contract checks are separate from runtime proof.

## LastSaaS

- Go 1.25 module, React/Vite frontend, MongoDB. Authentication, tenants, roles, Stripe billing, credit bundles, admin and telemetry are implemented source.
- RecordUsage deducts one complete bucket or another, not a combined amount. Example: 60 subscription + 60 purchased cannot pay a 100-credit request. It has no production reservation/settlement lifecycle or job idempotency key.
- HandleWebhook creates a processing marker before effects. On explicit error it deletes the marker; a crash can leave processing stuck. Bundle grants and event completion are not a single idempotent business transaction. Reconcile partial effects; do not simply delete processing rows and replay.
- The outgoing webhook retry queue is in memory. Do not use it as the generation queue or the only top-up-resume signal.
- MongoDB multi-document transactions require an appropriate replica-set/sharded deployment, not standalone. Never keep one open during a render.
- Original Dockerfile expects backend/config/prod.yaml, which is not tracked. Original CLAUDE instructions referenced absent Dockerfile.saas/fly.saas.toml. Archived original instructions are reference material; root deploy.md defines this project's status.
- Some integration tests skip without MONGODB_URI. A green test command with skipped billing tests is not a verified billing baseline.

## Animation baseline

See [the measured pilot](../research/README.md). The runtime is local and the director inputs are hand-authored. The old ViMax snapshot is archived. Review the isolated demo before using any logic on untrusted requests. T00 still needs actual LastSaaS verification.
