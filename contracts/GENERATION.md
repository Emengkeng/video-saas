# Managed generation API

Use the [production setup](PRODUCTIONS.md) with PRODUCTIONS_ENABLED=true, a MongoDB replica set, private MEDIA_ROOT and FFmpeg. GENERATION_MODE defaults to off. Choose simulate for local work. It creates fixtures and an isolated 10,000-credit allowance per tenant on first successful hold. Use a real JWT and X-Tenant-ID. All endpoints below start with /api/generation and require the current tenant owner. API keys and impersonation are denied.

## Configure routes

A root tenant owner can GET /routes for the catalog, configurations, counters and UTC budget usage. POST /routes creates or replaces a configuration by ID. Use one ID per model and billing account. The model is immutable for that ID. Reposting advances the revision and preserves usage, active jobs and health. Set enabled to false to stop new submissions. Keep each account stable until outstanding tasks have cleared.

Example simulation settings use fictional rates and rights.

```json
{
  "id":"GOOGLE_IMAGES",
  "model":"gemini-3.1-flash-image",
  "enabled":true,
  "credits":15,
  "micros":30000,
  "dailyMicros":300000,
  "monthlyMicros":3000000,
  "quality":90,
  "priority":1,
  "concurrency":2,
  "commercial":true,
  "license":"Simulation only",
  "verifiedUntil":"2030-01-01T00:00:00Z"
}
```

Add a second route with another id, model flux-schnell, credits 8 and quality 60 to exercise price differences. Routes start empty in each environment. Enter conservative whole-number customer credits and USD millionths per unit. Quality runs from 1 to 100. Lower priority numbers win ties. Keep license notes safe to show to customers.

| Kind | Models | Unit | Result |
| --- | --- | --- | --- |
| plan | OpenAI gpt-4o-mini, Google gemini-3.5-flash | script | JSON for storyboard submission |
| image | Google gemini-3.1-flash-image (Nano Banana 2), fal flux-schnell | frame | PNG |
| video | fal veo-3.1-lite, Runway gen4.5 | requested second | MP4 |
| lipsync | fal sync-lipsync-v2 | requested second | MP4 |
| voice | ElevenLabs eleven_multilingual_v2, OpenAI gpt-4o-mini-tts | Unicode code point | MP3 |

Voice routes require a voices map such as `{"voice1":"alloy"}` mapping the approved series voice reference to an authorized provider voice. These aliases are shared across tenants. Only register voices authorized for all customers. Commercial requests require a route marked commercial with a license note and future verifiedUntil. Operators are responsible for verifying terms, consent, attribution and platform disclosure. This field records their assessment. Recheck before publication.

## Quote and confirm

POST /quotes with a unique Idempotency-Key per intentional take. Repeating a key with the same request returns its current operation. Changed inputs return 409. For shots use an approved completed [storyboard](STORYBOARDS.md) and a zero-based shot index.

```json
{"kind":"image","board":"BOARD_ID","shot":0,"mode":"economy","maxCredits":15,"commercial":true,"minQuality":50}
```

For a plan use an approved series revision. The planner receives the script, settings and cast descriptions. Voice identifiers stay local during planning.

```json
{"kind":"plan","series":"SERIES_ID","script":"Lea opens the envelope.","mode":"balanced","maxCredits":50,"commercial":true}
```

- Economy favors the lowest customer price. Balanced minimizes price per quality point. Cinematic prioritizes quality. Optional pinnedModel restricts the list to one model. Pin a voice model when changing voices would break continuity.
- The server returns ranked routes, reservationCredits and expiresAt. Display the full hold and fallback list before approval. The hold covers the most expensive eligible option among up to eight candidates. Use a fresh key after the ten-minute expiry. A quote alone incurs no charge.
- POST /{id}/confirm with `{"credits":15}` matching reservationCredits. Repeating confirmation is safe. Insufficient funds return 402. Live holds debit purchasedCredits only. Subscription credits remain untouched.
- GET /{id} shows status, history, selected route, chargedCredits and releasedCredits. GET /{id}/output downloads a settled artifact if present. A missing file returns 404 and never triggers another provider purchase.
- Submit reviewed plan JSON directly to POST /api/series/{series}/storyboards with a new key. Review and approve the resulting board before generating media. Generated takes remain separate downloads. Use [episode assembly](EPISODES.md) for dialogue batches, lip-sync and chapter exports.

## Recovery

Go persists generationOperations, generationRoutes and generationBudgets in MongoDB. Confirmation and the wallet hold commit together. The dispatcher rechecks permission, route revision, rights, health, concurrency and both UTC windows before each POST. The claim reserves upstream cost and a slot in one transaction. Per-route caps cover configured estimates. They cannot cap a vendor invoice if the rates are wrong or several routes share a vendor account. Set vendor limits too.

A rejected initial authentication or rate-limit request frees its budget and puts the route on cooldown for one minute. An eligible fallback can then run. Success settles once and refunds any difference. Exhaustion releases the full hold. Async jobs persist task IDs before polling. An expired submission lease, uncertain outcome, invalid response or failed media save can leave a hold in review. No automatic second POST occurs in that state.

Root owners use GET /reviews for outstanding IDs, tenant, route, timestamps and available provider references. Check provider records first. POST /{id}/reconcile with evidence and one decision.

```json
{"tenantId":"TENANT_ID","decision":"unbilled","evidence":"Provider confirmed cancellation, support ticket 123"}
```

Use poll to query an existing remote ID again, unbilled to release a verified uncharged request, or charged to settle a confirmed charge. The last option can settle without a downloadable file. Keep disputed charges in review until resolved. The ledger retains the operator and evidence.

## Live pilot gate

Follow the [P19 checklist and route names](../docs/implementation/PILOT.md). Key presence does not enable routes or authorize purchases. Start with one silent video route. The [Codex handoff prompt](../docs/implementation/PILOT_PROMPT.md) defaults to a free preflight.

Use simulate until a paid pilot is approved. Live mode requires GENERATION_MODE=live, separately configured live routes and environment secrets named GENERATION_KEY_<route ID> on the Go service. Do not send credentials in route requests. Keep legacy worker credentials unset. Disable new routes and drain or reconcile outstanding jobs before disabling the service, switching environments or rolling back. Back up MongoDB and private media together.

Run make production-test for disposable integration checks and mocked provider responses. No live model availability, media hosts, rates, account permissions or output quality have been verified. Validate these with a small authorized pilot before rollout.
