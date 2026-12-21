# Handoff · 20 December 2026

The owner resumed development and moved away from the custom animation engine. The previous quality result remains below target. [Research snapshot](https://github.com/Emengkeng/video-saas/tree/bc23870425b9140ff8bf2a01d7872d72efd0469b) retains the old engine, films, contracts and task history.

P01 exercised Go submission, Redis 7 consumer recovery with a simulated stale pending entry, a duplicate request, conflicting count, missing media under another tenant, mixed resolutions and a silent clip joined to an audio clip. The two-second synthetic MP4 passed FFprobe duration and stream checks. Run make install verify smoke from the root. Error messages from the conflict and missing-input probes are expected.

At the P01 checkpoint P02 was next. See [acceptance criteria](ROADMAP.md). No customer-facing production endpoints, charged calls, real identity checks in the worker, visual approval, scale benchmark or deployment have been demonstrated. Keep the local harness private.

P01b adds the [directed pipeline](../architecture/ENGINES.md). Local tests verified reversed shot order by decoding pixels, camera grouping, replacement tone frequency and duration, silence padding, repeat submission, mode conflicts and failure when dialogue is missing. The current adapter accepts an authored plan and recorded audio. No model-generated performance has been validated. P02 now persists both mode and per-stage checkpoints.

## P02 · 20 December 2026

The opt-in LastSaaS server now owns authenticated free assembly. See the [operator and API reference](../../contracts/PRODUCTIONS.md). Current tenant members share access to approved jobs. Go verifies content digests, stores the dispatch intent inside the job and advances stages using Redis result keys. Both CLI and server use backend/pkg/productionqueue.

Local checks exercised MongoDB 7.0.26 as a single-node replica set, Redis 7, JWT middleware, two tenants, real FFmpeg workers and synthetic footage. The integration test controls relay ticks and reopens the service to simulate restart. It covers missing and modified inputs, duplicate and conflicting keys, deleted Redis data, recreated streams, terminal replay, authenticated download and membership revocation. It does not simulate host loss or a multi-node election. Run make install verify smoke production-test and go test ./... in apps/saas/backend. P03 followed. No frontend, paid calls or deployment in this phase.

## P03 · 20 December 2026

The owner requested real provider integrations before obtaining accounts. OpenAI planning and the private fal and ElevenLabs take commands are implemented with live calls disabled by default. Local tests covered HTTP contracts, failed POST replay protection, provider-shaped media through FFmpeg, immutable series and shot edits, tenant boundaries and the real storyboard worker. No live calls, credential checks, visual approvals or deployments took place. See the [operator guide](../../contracts/STORYBOARDS.md). P04 followed.

## P04 · 20 December 2026

[Managed generation](../../contracts/GENERATION.md) is ready for P05 UI integration in simulation mode. The Go API quotes one plan or approved shot at a time. The customer approves the maximum fallback hold. Reuse its operation ID through retries. Plan output can be reviewed and submitted through P03. Media downloads still require trusted import for P02 assembly.

Local tests exercised eight mocked adapters, MongoDB transactions, competing budget claims, cheaper fallback, insufficient funds, duplicate confirmation and completion, media loss, tenant isolation, operator review, interrupted submissions and saved-task polling after reopening the service. Simulation uses synthetic media. Live credentials, charges, provider invoices, quality, publishing rights and deployment remain unverified. P05 followed. Read the design workflow before UI work.

## P05 · 20 December 2026

[Quick Create and Studio](../../contracts/STUDIO.md) now support creating, reviewing, pricing, tracking and downloading individual takes. [Evidence](../design/P05.md) includes browser screenshots, test coverage, existing frontend failures and unverified accessibility checks. Go tests, production package vet, command build, make verify, frontend build and scoped ESLint passed. No live calls or deployment. P06 followed. Preserve the distinction between selecting a take for preview and choosing approved assets for chapter assembly.

## P06 and P07 · 20 December 2026

Local engineering is complete for [episode exports](../../contracts/EPISODES.md). See [timing and recovery evidence](LONGFORM.md) and [UI review](../design/P06-P07.md). Studio uses the existing billing system for voices and lip-sync. FFmpeg assembly does not trigger provider calls. P19 owns live verification and cost measurement. No external generation, spending, cloud deployment or film publishing occurred.

## 21 December 2026 · Creator workflow

Use the [current walkthrough](../../contracts/STUDIO.md) and [screen evidence](../design/CREATOR.md). The changes preserve the P19 pilot gate and current payment controls. No live generation or deployment occurred.

The Go suite, production vet, command builds and STUDIO_BROWSER_TEST=1 make production-test passed locally before the session restart. The integration used disposable services, FFmpeg and simulated generation. The opt-in long-form benchmark was skipped. After resuming, npm run build, three studio unit tests and all five Chromium studio.spec.ts cases passed. Frontend-wide npm test still reports two existing errors.test.ts expectation failures. npm run lint still reports the baseline 21 errors and three warnings outside the changed files. Use the browser and test commands from the frontend directory. The next pilot should check whether a new creator can make a draft and explain the maximum charge without assistance.

## 21 December 2026 · Batch 1

P08–P10 implemented locally. Next is P11, story world and style. See the [casting contract](../../contracts/CASTING.md), [architecture](../architecture/BIBLE.md) and [screen review](../design/CASTING.md). MongoDB startup extends the validator for seriesRevisions. Older snapshots need no rewrite. Speech labels and a limited English vocabulary drive editable suggestions. No inference of ethnicity or biological relationships. Portraits guide text prompts only.

Go 1.25.5 passed go test ./..., go vet ./internal/production and go build ./cmd/... from apps/saas/backend. STUDIO_BROWSER_TEST=1 make production-test passed on isolated MongoDB and Redis with simulated generation, the real queue and FFmpeg. The optional long-form benchmark was skipped. No worker edits, provider purchases, deployment or live quality claims.

From apps/saas/frontend, npm run build passed with the bundle size warning. Scoped ESLint passed. Seven Vitest studio cases and seven Playwright studio.spec.ts cases passed. The full npm test run had 10 passes and two pre-existing src/utils/errors.test.ts failures. npm run lint reports the same 21 errors and three warnings outside the changed screens. The release gate stays open.

## 21 December 2026 · Batch 2

P11–P13 implemented. Next is P14, tracking changes across scenes. Read the [world contract](../../contracts/WORLD.md) and [screen review](../design/WORLD.md). Older snapshots can omit all new fields. Use explicit scene placements for now. Language is a creative direction only. Review prose for conflicts with structured character details.

Go tests, production vet, command builds and STUDIO_BROWSER_TEST=1 make production-test passed with isolated MongoDB and Redis, the real worker, FFmpeg and simulated providers. The optional long benchmark was skipped. No purchases or deployment. The browser flow now selects the Scene details disclosure directly.

Frontend build passed with a large chunk warning. Scoped lint, 10 Studio unit cases and 8 Studio browser cases passed. Full npm test had 13 passes and the same two errors.test.ts failures. Full lint still reports 21 errors and three warnings outside Studio. These checks and live quality validation remain open for release.

## 21 December 2026 · Batch 3

P14–P16 implemented locally. Next is P17, guided creation. Read the [contract](../../contracts/TIMELINE.md) and [screen review](../design/TIMELINE.md). Go startup creates digitalActors and updates the series validator. Existing revisions need no rewrite. Actor records document declared rights. Live fidelity and permission verification remain open. Story order is per chapter and uses explicit facts and assignments.

Go tests, production vet and command builds passed. STUDIO_BROWSER_TEST=1 make production-test passed against isolated MongoDB and Redis with the actual queue, worker, FFmpeg and simulated providers. Verified workspace isolation, changed portrait rejection, approved history, actor reuse, handoff confirmation and readback. Skipped the optional long benchmark. No paid calls, deployment or worker edits.

Frontend build passed with the existing bundle warning. Scoped ESLint, 13 Studio unit tests and 9 Chromium studio.spec.ts tests passed. The browser checks caught a duplicate review and a hidden mobile result. Both were fixed and retested. Full npm test had 16 passes and two existing src/utils/errors.test.ts failures. Full lint still reports 21 errors and three warnings outside the changed area.

## 21 December 2026 · Batch 4

P17–P18 complete locally. See [guided setup and simulation](../design/GUIDED.md). The local proposal uses explicit headings and speech cues. Continue to scenes saves the series, Save scenes persists the chapter and approval remains separate. Old records need no migration. P19 is next. Do not run paid checks without approval of the spending ceiling.

Go 1.25.5 passed go test ./..., go vet ./internal/production and `go build ./cmd/...`. Both make production-test and STUDIO_BROWSER_TEST=1 make production-test passed on isolated MongoDB and Redis with the actual storyboard worker, FFmpeg and simulated generation. Exercised guided review, reload, approval, price changes, repeated confirmations and a resumed two-chapter export. The optional long benchmark was skipped. No paid calls, worker changes or deployment.

Frontend build passed with the bundle warning. Scoped ESLint, 16 Studio unit tests and 10 studio.spec.ts Chromium tests passed. Full npm test had 19 passes and two existing src/utils/errors.test.ts failures. Full lint reported the same 21 errors and three warnings outside Studio.

## 21 December 2026 · P19 preparation

Start with the [free preflight](PILOT.md) or copy the [Codex prompt](PILOT_PROMPT.md). The proposed $10 ceiling has no approval. No keys, balances or live access verified. Begin with fal video only. Review before adding voice, sync or alternatives. Subscription work comes after accepted quality and costs, then infrastructure. Documentation only. No application tests, live generation, charges or deployment in this update.
