# P19 · From one provider to a release decision

**Status on 21 December 2026** — No paid run recorded. Start with fal.ai only. The proposed US$10 is a ceiling for the first visual experiment, subject to explicit approval. A funded account or a configured key grants no spending authority. Use the [new Codex session prompt](PILOT_PROMPT.md) to resume.

## 1. Prepare the accounts

Create API access and enable billing only for the stage you intend to test. An account on every platform is optional. Confirm the model is available to that account, the current unit rate and minimum charge, permitted use and any provider spending controls. Keep automatic top-ups off for the pilot where possible. Account deposits and subscription fees are separate from generation spend.

Inject secrets into the **Go API process** through a private local launcher or secret manager. The name must be `GENERATION_KEY_` followed by the exact route ID. These are proposed IDs for new routes. If a route exists, use its real ID. Plain vendor key names alone will not work. Restart the isolated Go process after changing its environment. A new Codex session may have a different machine or environment. Check availability again there.

| When | Account | Go environment variable | Model in this repository |
| --- | --- | --- | --- |
| First visual test | [fal](https://fal.ai/) | `GENERATION_KEY_FAL_VIDEO` | `veo-3.1-lite` |
| Optional still baseline | fal | `GENERATION_KEY_FAL_IMAGE` | `flux-schnell` |
| First spoken line | [OpenAI](https://platform.openai.com/) | `GENERATION_KEY_OPENAI_VOICE` | `gpt-4o-mini-tts` |
| After video and voice | fal | `GENERATION_KEY_FAL_SYNC` | `sync-lipsync-v2` |
| Compare pictures | [Google AI Studio](https://aistudio.google.com/) | `GENERATION_KEY_GOOGLE_IMAGE` | `gemini-3.1-flash-image` |
| Compare motion | [Runway](https://dev.runwayml.com/) | `GENERATION_KEY_RUNWAY_VIDEO` | `gen4.5` |
| Compare voices | [ElevenLabs](https://elevenlabs.io/) | `GENERATION_KEY_ELEVEN_VOICE` | `eleven_multilingual_v2` |
| Optional planning | OpenAI | `GENERATION_KEY_OPENAI_PLAN` | `gpt-4o-mini` |
| Compare planning | Google AI Studio | `GENERATION_KEY_GOOGLE_PLAN` | `gemini-3.5-flash` |

One account credential can supply several variables if its permissions cover those routes. Track the combined bill across them. Never expose keys in chat, Git, frontend variables, shell history, route JSON, screenshots or worker logs. Keep legacy planner credentials unset. Check presence by name only in the launch environment, for example `test -n "${GENERATION_KEY_FAL_VIDEO:-}" && echo configured || echo missing`. This checks neither validity nor the running server.

## 2. Rehearse without paying

1. Read [Studio](../../contracts/STUDIO.md), [production setup](../../contracts/PRODUCTIONS.md) and [generation](../../contracts/GENERATION.md). Use a private pilot instance, a separate database with a replica set, Redis, private media storage, FFmpeg, Go and the storyboard worker. Keep customer traffic out. Set `PRODUCTIONS_ENABLED=true` and `GENERATION_MODE=simulate`.
2. Run `python3 scripts/verify_repo.py` and `STUDIO_BROWSER_TEST=1 make production-test` from the repository root with the documented dependencies. The disposable test database is separate from the pilot. Check quote expiry, repeated confirmation, recovery and downloads before proceeding.
3. Use a signed-in root workspace owner to manage routes and a signed-in pilot owner for quotes and approvals. Confirm the selected workspace and role. Review `GET /api/generation/routes`. Operator route settings apply across the environment. Keep unrelated routes off in the isolated instance.
4. Rehearse the board below with the simulator. Confirm the storyboard is approved. Keep its revision and scene numbers. Verify the private pilot workspace has enough **purchasedCredits** for live holds through an authorized allocation. Simulated credits, subscription credits and the fal balance cannot substitute for each other. Do not change a real customer balance. If access or funding is missing, record the blocker.
5. Estimate the most expensive next attempt, including minimums, rounding and tax where applicable. Record approved scope, remaining USD and provider limits. Get explicit approval for the provider, ceiling and test stage before enabling live generation. Do not purchase subscriptions or deploy anything as part of this rehearsal.

## 3. Configure one live route

After approval, drain simulation jobs. Start the isolated Go service with `GENERATION_MODE=live` and only the needed credentials. Confirm the environment in Studio. Live routes have to be configured separately. Use `POST /api/generation/routes` with the owner session and workspace header. This example starts **disabled**.

```json
{
  "id": "FAL_VIDEO",
  "model": "veo-3.1-lite",
  "enabled": false,
  "credits": 1,
  "micros": 30000,
  "dailyMicros": 1000000,
  "monthlyMicros": 1000000,
  "quality": 70,
  "priority": 1,
  "concurrency": 1,
  "commercial": false
}
```

The [fal pricing page](https://fal.ai/models/fal-ai/veo3.1/lite) listed $0.03 per silent 720p second when checked on 21 December 2026. Verify again before use. At that rate a four-second shot is $0.12 and 30 seconds is $0.90 before retries. The example uses one internal pilot credit per second and a $1 initial route allowance. Neither is a retail price. Update the estimated USD millionths per unit and UTC daily and monthly caps before enabling. Repost the full reviewed configuration with `enabled` set to true. Verify by reading the routes back. Never change accounts under an existing route ID.

The server estimates costs by route. Its counters do not enforce a combined vendor invoice ceiling. Keep a separate cumulative spend log across routes and calendar boundaries. Count pending or uncertain attempts at their maximum. Stop before another request could exceed either the current stage allowance or the approved total. Never increase limits automatically.

## 4. Test one original silent story

Use a private, noncommercial test with permission to use all material. The current fal video adapter sends text for 720p landscape video with audio off. A picture generated separately is not passed into that video request. Use **No dialogue** on every shot because [assembly](../../contracts/EPISODES.md) requires a voice take for every speaking shot.

Create a board for *The Last Bus*. Keep Ada in a yellow raincoat with short curls and Ben in a blue shirt with round glasses. The setting is one covered bus stop at dusk. Set the durations manually in Scene details. Put the red bag in the objects list. Keep screen direction, cast descriptions and style consistent.

| Stage | Shots to add | Proposed maximum new spend | Review before continuing |
| --- | --- | ---: | --- |
| A | 1 · 4s. Ada waits with the red bag. | $1 | Check a playable file, face, hands, motion and actual charge. |
| B | 2 · 6s. Ben approaches from the right. Ada hands him the bag. | $2 | Check two distinct people, contact and the handoff. |
| C | 3 · 6s. Ben puts the bag on the bench. 4 · 6s. Ada points to the arriving bus. | $3 | Check faces, outfits, location, bag and direction across cuts. |
| D | 5 · 8s. Ben retrieves the bag and both board the bus. Assemble the five accepted takes once. | $4 | Watch the full 30 seconds. Check duration, cuts, continuity, download and final spend. |

1. On the approved board choose **Video clip**, **Economy**, and clear **Commercial use** for this private test. Set the credit limit to the expected hold. Select **Check price**. Verify the exact shot, provider route, live mode, expiry, available credits and maximum. A quote alone is free. Stop on any mismatch.
2. Confirm one take within the approved scope. Wait for settlement. Download and inspect the actual clip. Compare the operation record, internal credit debit or refund and provider usage. Keep accepted clips for the final cut. Never regenerate all five by default.
3. On a timeout, missing file or unclear charge, stop. Check operation history and provider records. Use the [review and reconciliation process](../../contracts/GENERATION.md#recovery) before considering another submission. Do not blindly resubmit. A deliberate retake uses a fresh quote and counts toward the same ceiling.
4. In **Make movie**, also clear **Commercial use**. Select the accepted takes, review the edit and download privately. If the footage fails a checkpoint, record the failure and fix or narrow the experiment before continuing. If identity drifts, evaluate reference-image support before paying for longer stories.

## 5. Add one capability or challenger at a time

Each expansion needs an agreed budget. Freeze the baseline script, look, camera, duration and review criteria. Change one variable at a time. Disable competing routes for the capability under test or pin the model through the API. Keep existing dependencies available. Record any changed settings.

1. **Dialogue** — Make a new board revision with one short speaking shot. Add OpenAI voice alone. Map its actual speaker alias to an authorized voice in `voices`. Generate matching video and speech for that exact approved board and shot. Check pronunciation, emotion, pacing and audio length. Prior board takes cannot be attached to the new board.
2. **Lip-sync** — Add fal sync only after both takes settle. Test one visible speaker. Review mouth timing, face stability and whether the intended face moves. Keep unsynced output for comparison.
3. **Alternatives** — Compare Runway against the same fal video prompt, ElevenLabs against the same spoken line, or Google images against a fal still. Start with the weakest result. Compare optional OpenAI and Google planning against the same free outline if planning is a problem. Skip accounts that add no useful comparison.
4. **Routing** — Once two alternatives pass independently, rehearse fallback and failure handling in simulation. Verify a disabled route is skipped, a higher quote requires fresh consent and an uncertain submission stays in review. Do not trigger live failures to force a fallback.
5. **Scale** — Review one minute of acting, voice and lip-sync, five minutes of identity continuity, then an original 10-minute story. Only extend to 30 minutes, 60 minutes and multiple episodes after the previous length passes and the next budget is approved. Measure generation and assembly time separately.

## 6. Decide whether to proceed

Copy this record per attempt into a private test log. Commit only a sanitized summary to the [handoff](HANDOFF.md). Never commit customer media, credentials or signed download links.

| Record | Enter |
| --- | --- |
| Scope | Date, approver, stage, total cap, remaining allowance, board revision and shot |
| Attempt | Provider, model, settings, attempt number, operation ID, provider reference and elapsed time |
| Spend | Quote, internal hold, final debit, refund, actual USD charge, unresolved maximum and total to date |
| Review | Accepted seconds, identity, movement, object continuity, audio, sync, defects and decision |
| Next | Keep, retry with reason, change one variable or stop |

For each comparison calculate **cost per usable minute = total actual USD spent including discarded takes × 60 ÷ unique accepted seconds**. Count each accepted second once. If no footage passes, report zero usable seconds and stop. Calculate projected subscription costs from actual usage including planning, speech, storage, delivery and retries.

Advance only when the reviewer accepts the footage at the intended duration, costs reconcile, recovery avoids duplicate charges and the measured cost fits an agreed margin target. Otherwise document the blocker and repeat only that test. Disable pilot routes, resolve pending work and switch back to simulation or off. Keep media private.

**P20A · Subscriptions** — Use the accepted results to set allowances, overages and monthly and annual pricing. Validate margins under heavy use, payments, refunds and regional costs before committing to a plan.

**P20B · Production infrastructure** — Size queues, workers, storage and delivery using measured load. Verify tenant isolation, spending controls, monitoring, abuse prevention, retention, restore and rollback in staging. Obtain separate approval for infrastructure spending, deployment and release. Check rights and platform disclosures before publishing.
