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

## ViMax

- Source includes direct pipelines, interactive Web/TUI/CLI, MCP jobs, artifact reuse, character portrait reuse and per-shot asynchronous work.
- MCP allows one active job per workspace. Web has a global active agent and shared SSE broadcasts. Neither is a public multi-tenant service.
- Most video cache hits use file existence, not validated complete media. Provider IDs are not generally durable recoverable checkpoints.
- Global logging/stdout suppression and shared config/active-session state discourage unrelated tenant jobs in one Python process.
- Google Veo and OpenRouter video paths exist. The named MiniMax YAML uses MiniMax chat, Google images and Google video. Agent config and direct-pipeline YAML have different shapes.
- MiniMax Hailuo can use a compatible OpenRouter model, but no native direct MiniMax video adapter was implemented in the audited tree.
- Novel mode's agent output is scene directories rather than one final episode file. Whole-episode assembly, exact timing and long-duration resource behavior need explicit work.

## Agnes adaptation lessons (not bundled)

Reference: https://github.com/easyeye163/vimax-agnes at 422745f91debc8de79b357862060c372d684f95d.

Its local story/script/reference/scene cache and persistent task-ID scripts are useful patterns. Offline mocked checks showed stale input reuse and zero-byte media accepted as cache hits. Its video adapter contains an await-outside-async syntax error. Example scripts contain hard-coded credentials and machine-specific paths; do not copy or use them. No Agnes scripts/keys are included here.

Agnes v2.0 is retired. Current integration needs the 2.5 API shape, video_id retrieval and account-specific quota verification. Promotional free pricing is not a permanent business cost. Keep Agnes, Veo and MiniMax as separately qualified provider options.

## Verification environment

The earlier engine audit ran 43 selected passing tests and skipped 3 MCP integration tests; that does not certify this assembled repository. The shell program named go in this preparation environment did not accept go version, so no LastSaaS Go build is claimed. T00 must use a verified Go compiler and isolated test database.
