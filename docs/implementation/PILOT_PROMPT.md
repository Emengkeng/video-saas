# Resume the paid testing plan in Codex

Open the video-saas repository in a session that can access the private test environment. Copy the prompt below. The default authorizes preparation only. If you later approve spending, specify the provider, exact stage, maximum total including retries and when to stop.

```text
Continue Emengkeng/video-saas from the latest main branch. Check git status and preserve existing work. Read AGENTS.md, PROJECT_STATE.json, docs/START_HERE.md, the latest docs/implementation/HANDOFF.md, docs/implementation/ROADMAP.md, docs/implementation/PILOT.md and contracts/GENERATION.md. Use the repository as the source of truth. Resume the first incomplete pilot checkpoint. Do not repeat completed paid work.

Start with the free preflight. Even if all provider keys exist, use fal.ai alone for the first visual baseline. Verify the Go service can access the required route-specific environment variables by name and presence only. Never print secrets, paste them into files, log full environments or commit keys. Check the isolated test workspace, owner access, internal purchased credits, provider billing access, current rates, network access, media storage, workers and spending controls. Run the local simulation and prepare the five-shot silent board from PILOT.md. Keep generation in simulation until authorized. If something is missing, complete the independent checks and tell me exactly what is missing.

This prompt approves no spending. Unless I explicitly authorize a live stage and USD ceiling, stop before enabling live generation and show the estimated first take, maximum exposure and proposed next step. An account balance or API key is not approval. Never top up accounts or start subscriptions.

For an authorized run, keep only the approved routes enabled, confirm one take at a time, inspect actual footage, reconcile provider charges and count retries and unresolved requests against the cap. Stop on uncertain billing, quality failure or the agreed boundary. Bring me the private results before adding providers or increasing duration. Compare one additional capability at a time. Keep subscriptions and production infrastructure pending until the P19 decision is recorded. Do not publish or deploy.

Update the project state, handoff and changelog with sanitized evidence and the next checkpoint. Distinguish simulation from live results, report actual spend and cost per usable minute, and leave no unattended live route enabled. If a job is unresolved, follow the recovery instructions before changing modes.
```
