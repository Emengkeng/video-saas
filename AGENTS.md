# Working agreement

## Research only • 17 December 2026

Read PROJECT_STATE.json first. While implementation_paused is true, selected_task is null. Keep all roadmap work paused, including BEAT01, SaaS, UI and production engine changes. A generic “continue” or “next task” refers to the [quality investigation](docs/research/quality/PLAN.md). Review [the experiments](docs/research/quality/README.md) and the user's assessment before proposing or running one isolated test. Never claim visual review from metadata alone.

Record the outcome, media, reproducible steps, manual work and remaining defects. Only resume product implementation after the user accepts the visual result and directs resumption. Record that decision in the handoff and project state before selecting an implementation ID. Technical checks alone cannot authorize this change.

## Required reading order

1. This file.
2. `docs/START_HERE.md` and `PROJECT_STATE.json`.
3. During the pause, use the research plan above. Otherwise read `docs/implementation/ROADMAP.md` and the single selected task file.
4. That task's prerequisite specifications and applicable local instructions.

Do not treat this chat, copied source READMEs or archived research as a replacement for current project state.

## Frontend and UX

For any user-facing change or review, read [the frontend workflow](docs/design/README.md), [reference board](docs/design/REFERENCES.md) and [evidence template](docs/design/EVIDENCE.md) before editing. Follow build or audit mode and record visual and interaction evidence. Keep required unverified checks open.

## Product and ownership

Build AI-directed 2D series with reusable rigs, versioned world state and eventually measured 50-minute episodes. LastSaaS supplies the business application. services/animation supplies the local CharAI runtime. archive/vimax is historical only. Never execute model-supplied scripts or load customer JavaScript. Reuse before adding another framework. We own and may edit these source copies. There is no obligation to keep upstream compatibility or merge upstream releases. Preserve attribution. Do not replace React/Vite or MongoDB without a recorded decision and the user's authorization.

## One task at a time

Implement only the selected task ID. Check dependencies first. If a prerequisite is not verified, explain the precise missing condition and stop dependent work; continue independent investigation if useful. Do not automatically run the next task. A task can be split further and its unfinished scope recorded. Do not batch unrelated refactors, dependency upgrades, redesigns or infrastructure migrations into it.

Record current task and evidence in PROJECT_STATE.json. Update docs/implementation/CHANGELOG.md, task status and docs/implementation/HANDOFF.md after each task. Separate actual implementation, passing tests, skipped tests and proposed work. Never mark runtime/provider/billing behavior verified using only mocks or a successful build.

## Engineering invariants

- All customer data, media, job actions and credit operations are tenant-scoped; identifiers alone confer no authority.
- Money/credits use integer units. Server-side quotes determine price. Reserve before paid submission. Settlement/release are idempotent and reference a reservation.
- MongoDB is business truth; Redis/Asynq transports job references. Queue retries never authorize duplicate generation or charges.
- Provider task IDs, operation IDs and uncertain submissions must survive restarts. A timeout is not proof of provider failure.
- Canonical references and approved plans are immutable versions. A cache hit needs matching inputs and validated assets, not file existence.
- Run each active render in an isolated workspace. Never expose engine UI, arbitrary YAML/class imports, file paths, shell tools or provider credentials publicly.
- Update Go model validation, MongoDB schema, indexes, migrations and meaningful tests together.
- Keep backward compatibility for our saved projects/contracts or provide an explicit migration. Upstream compatibility is not required.

## Execution

Prefer existing commands and libraries; do not write a custom authentication framework, payment gateway, queue engine, media encoder or general-purpose agent framework. Use mocks and test mode by default. Real paid generation, live payment actions, publishing, production migration and deployment require the appropriate explicit user instruction. Do not access credentials embedded in external example code. Local reversible edits and tests are authorized within the selected task.

For tests, use an isolated database whose name contains `test`; ensure integration suites actually run rather than silently skip. No production data. Report absent tooling instead of substituting a different program named `go`. Do not install random dependencies or make broad upgrades merely to silence a failure.

## Evidence and scope

Read source before changing it. Do not repeat a README claim as verified performance/security. Cite local files/functions when explaining findings. Never promise perfect consistency, exactly-once remote API execution, unlimited quotas or 50-minute support before its gates pass. Start short and progressively validate duration.

## Completion format

State selected task, concrete behavior changed, files, validation results, remaining risks and next task suggestion. Leave the next task unstarted. Maintain a concise progress update during long work.
