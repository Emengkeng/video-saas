# Acceptance edge-case matrix

Target acceptance criteria, not passed tests. Each task references its relevant IDs. Record concrete test/measurement evidence in its completion entry.

| ID | Scenario and required behavior |
| --- | --- |
| B01 | Wrong compiler or missing tool: record actual version; do not claim build passed. |
| B02 | Integration tests silently skip without a replica-set test DB: require executed test evidence. |
| B03 | Same Stripe event arrives concurrently: one owner, one financial effect. |
| B04 | Crash after grant but before event completion: restart never grants twice. |
| B05 | Old invoice/subscription event arrives late: newer billing state preserved. |
| B06 | Async payment/refund/dispute after credits used: auditable adjustments and spending restriction policy. |
| C01 | Negative/zero/overflow credit and currency values: reject or handle explicit no-cost operation. |
| C02 | Tenant/user id manipulation: cannot read or spend another tenant balance. |
| C03 | Duplicate grant key across distinct webhook events: one grant. |
| C04 | Many concurrent reservations: total reserved never exceeds eligible funds. |
| C05 | 60 subscription + 60 purchased, cost 100: allocate both correctly. |
| C06 | Same idempotency key with changed payload: conflict, not a new charge. |
| C07 | Duplicate settle/release or lost response: one ledger effect. |
| C08 | Renewal/expiry during hold: retain allocation and never mint new credits on release. |
| C09 | Actual spend exceeds hold: liability recorded, new operations paused, no silent overdraft. |
| C10 | Cancelled/expired approval after top-up: no automatic unauthorized resume. |
| C11 | Migration rerun/interruption: no duplicated grant or changed total. |
| C12 | Legacy deduction during migration: prevent mixed double spending with explicit rollout boundary. |
| P01 | Changed script/style after quote: old approval cannot render new plan. |
| P02 | Concurrent tabs and tariff change: optimistic version check and reapproval. |
| P03 | Free plan/expired entitlement: enforce mode/duration/concurrency server-side. |
| A01 | Zero-byte/truncated media or HTML response: reject cache hit. |
| A02 | Same filename different prompt/reference/model: fingerprint mismatch invalidates correct dependencies. |
| A03 | Upload succeeded but manifest commit failed: reconcile staged object. |
| A04 | Expired provider URL or missing checkpoint object: recover without blind regeneration. |
| A05 | Traversal, symlink, MIME/pixel/duration bomb, internal URL: reject before unsafe execution. |
| A06 | Absolute artifact paths restored on new host: preserve topology or explicit migration. |
| J01 | Crash before/after enqueue acknowledgement: operation survives and duplicate delivery harmless. |
| J02 | Redis restart/loss: reconstruct dispatch from Mongo state/outbox. |
| J03 | Expired lease and late worker: fenced result cannot overwrite current output. |
| J04 | Cancel during provider submission: reconcile outstanding work and settle once. |
| J05 | One tenant floods queue: bounded fair scheduling. |
| J06 | Worker timeout/death or malformed result: preserve operation/asset evidence. |
| J07 | Top-up after credit pause vs manual pause: resume only authorized credit-paused work. |
| R01 | Submit response lost: submission_unknown, no automatic replacement. |
| R02 | 429/5xx/outage: bounded retries, shared quota coordination, circuit breaker. |
| R03 | Known remote task completes after restart: poll/download rather than recreate. |
| R04 | Model price/capability/availability changes: revalidate quote and approval. |
| R05 | Keep optional service task and asset IDs distinct. |
| R06 | Image hosting via img2img changes image or is billed: validate identity/hash policy and account for cost. |
| R07 | Separate text, voice, art and optional video credentials, contracts and prices. |
| R08 | Fallback requires unsupported frame/audio/privacy setting: block instead of downgrade. |
| R09 | Two providers billed after uncertain first submit: prevent via reconciliation and incident handling. |
| K01 | Multi-character identity swap across scenes: reference-role mapping and review. |
| K02 | Character wardrobe/voice update mid-episode: immutable bible pin. |
| K03 | Previous-frame drift across many shots: canonical re-anchoring and bounded repair. |
| K04 | Reference deletion/consent withdrawal: dependency tombstones and access/deletion policy. |
| M01 | Dialogue and subtitles drift: explicit timed tracks. |
| M02 | Preview charged as export or inverse: verify tier and tariff. |
| M03 | Optional generated insert exceeds allowance: new bounded quote. |
| L01 | Disk/RAM/PID exhaustion at assembly: bounded resources and resumable manifest. |
| L02 | Mixed codecs/frame rates/audio layouts: normalize or validated stream copy. |
| L03 | Corrupt scene in long episode: repair scene without re-rendering accepted others. |
| L04 | 50-minute claim: measured multi-episode quality/cost/resource evidence, not settings alone. |
| S01 | Resource lookup by id across tenants: mandatory scope and membership tests. |
| S02 | Public engine/shell/arbitrary class config or credential leakage: disallow and scrub. |
| S03 | Upload/callback SSRF, replayed worker result: bounded networking and authenticated fenced results. |
| U01 | Empty/oversized source, slow network, reconnect: clear validation and recoverable UI. |
| U02 | Approve click repeated or stale: one approved immutable operation. |
| U03 | Progress says complete but validation failed: truthful recoverable state. |
| O01 | Backup restore replays grants/tasks: reconciliation mode with submissions disabled. |
| O02 | Media retention while paused: visible deadline and protected active leases. |
| O03 | Provider wallet drained vs customer credits present: queue/pause and operator alert. |
| O04 | Promotion ends or full subscription allowance consumed: sustainable tariff sensitivity. |
| O05 | Refund/support/repair/CAC/churn higher than assumed: revise pricing based on observed cohorts. |
| D01 | Reject unknown actors, unbounded durations, arbitrary executable content, overlapping exclusive channels and unreachable contacts. |
| D02 | Preserve a single prop through overlapping hand grips and cross-scene cuts. |
| D03 | A changed voice take invalidates dependent timings without disturbing unrelated scenes. |
| D04 | Check step order, replay hashes, planted feet, frame boundaries and camera coverage. |
