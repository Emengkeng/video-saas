# Verification strategy

## Repository checks (available now)

Run python3 scripts/verify_repo.py and python3 scripts/check_contracts.py. They check repository organization, links, task dependency order, source provenance and example contracts without credentials. These are not application integration tests.

## Runtime baseline (T00)

Use a real Go compiler matching apps/saas/backend/go.mod, Node matching the app's chosen supported version, Python 3.12, FFmpeg and a local MongoDB replica set. Install from go.sum, package-lock.json. Record exact tool versions and all commands.

Backend: from apps/saas/backend run go build ./... and LASTSAAS_ENV=test go test -short ./.... Run database-backed suites with an isolated DATABASE_NAME containing test and MONGODB_URI for a replica set; confirm nonzero executed integration tests, not just skips. Never point tests at production.

Frontend: from apps/saas/frontend run npm ci, npm run build, npm test and npm run lint. Add product component/e2e tests only for behavior implemented in the selected task. E2E auth/billing needs the actual local server and test-mode dependencies.

Engine: run make animation-install, make animation-test and make demo. Check FFmpeg decoding and matching audio/video duration. Review hand contact, mouth timing and camera crops. No live providers.

## Meaningful integration tests

Use fake provider create/poll/download with deterministic failure injection and a real isolated DB/queue/storage emulator. Test concurrent reservations, duplicate events/delivery, uncertain submissions, crashes at each persistence boundary, lease fencing, top-up resume and expired quotes. Assert ledger and provider call counts, not just HTTP response status.

Live sandbox Stripe and paid AI smoke tests are separate explicit gates; require authorized credentials and a fixed budget. Verify observed account charges, not only an SDK response. No paid calls in default CI.

Duration gates: short scene -> multi-scene -> 5 -> 15 -> 30 -> 50 minutes. Capture CPU/RAM/disk/PIDs, queue age, p50/p95, accepted-minute cost, failure/repair ratios and continuity defects. Load-test registered users, active Web sessions, paying customers and concurrent generation operations independently.

Review EDGE_CASES.md per task. Update evidence and project state; never represent proposed acceptance criteria as passed tests.

## Visual and interaction checks

Apply the [frontend audit](../design/README.md) and [evidence record](../design/EVIDENCE.md) to changed screens. Separate visual inspection from component tests, browser behavior and server integration.
