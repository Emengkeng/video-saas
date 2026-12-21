# Episode production

## Local walkthrough

Use the [Studio setup](STUDIO.md) and [managed generation settings](GENERATION.md). Stay in simulate. Configure enabled test routes for video, voice and optionally sync-lipsync-v2. Each voice route needs a mapping for the speaker's canonical voice. The simulator uses color clips, tones and unchanged video for lip-sync. It does not animate mouths.

1. Create and approve a board. Render the video takes to include. Open Make movie on the approved board.
2. Set a title, episode number and rights requirement. Check price for all dialogue shows a price for every speaking shot, including those with prior takes. Confirm only if every line needs recording. Use the individual shot inspector for a single replacement.
3. Choose each video and voice. To synchronize a face, quote and confirm lip-sync for the selected pair. Choose the resulting sync version after settlement. Changing either input clears the sync choice. Open the shot in a second tab to compare takes.
4. Append approved boards from the same immutable series revision in playback order. Reuse that revision for later episodes to keep cast and setting references stable. Review selections before attesting to media rights. Unsubmitted edit lists live in the current tab.
5. Assemble without another AI purchase. Track progress in My movies. Download the MP4 and SRT separately. An export replaces clip audio with the selected dialogue or silence. Background music and ambient mixing are outside this pass.

## Billing and source identity

All endpoints require a current owner membership, JWT and X-Tenant-ID. API keys and impersonation are denied. Scope is the tenant and active generation environment.

POST /api/generation/dialogue accepts a [voice quote](GENERATION.md) without a shot index and with a fresh Idempotency-Key. maxCredits caps the whole group. The response includes ids, credits and per-line items in script order. Submit just ids and credits to POST /api/generation/reserve after reviewing the quote. The hold is atomic. Per-line operations settle independently. Only confirmed operations can dispatch. Check individual states before retrying. Uncertain submissions retain their holds for review.

For lip-sync use POST /api/generation/quotes with kind lipsync, video and audio operation IDs, board, shot, commercial, mode and maxCredits. Price is per requested second. The selected video and voice must be settled takes for that exact shot. The [fal Sync Lipsync v2 adapter](https://fal.ai/models/fal-ai/sync-lipsync/v2/api) sends bounded inline media (16 MiB per input) to the provider only on confirmed live work. Keep this route disabled until approved pilot testing verifies payload limits, billing, face selection, permissions and quality. The server resolves private files. Clients cannot choose URLs or file paths.

## Export API

POST /api/exports requires an Idempotency-Key. Example for a board with two shots, one silent.

```json
{
 "title":"Rain","episode":1,"commercial":true,"rightsConfirmed":true,
 "chapters":[{"board":"BOARD_ID","shots":[
   {"video":"VIDEO_ID","voice":"VOICE_ID","sync":"SYNC_ID"},
   {"video":"OTHER_VIDEO_ID"}
 ]}]
}
```

Omit sync to keep the original video. Each approved board appears once with all shots in order. The cap is 75 chapters and 3,600 seconds. Every chapter must use the same series revision. The server verifies take type, owner tenant, shot index, exact sync inputs, settlement and commercial eligibility. Commercial downloads stop at the earliest recorded license expiry. Verify distribution, consent and disclosure requirements separately.

| Method | Path under /api/exports | Purpose |
| --- | --- | --- |
| GET | collection root | Recent 200 records |
| GET | /{id} | Frozen selections, episode metadata, done/count, state and retention |
| GET | /{id}/movie or /{id}/captions | Completed private file |
| POST | /{id}/retry | Resume failed assembly with the same inputs |
| DELETE | /{id} | Queue removal of a completed or failed export |

New submissions reserve 2,000,000 bytes per second plus 4,000,000 bytes per export against STUDIO_EXPORT_BYTES (10 GiB per tenant by default). Exceeding the allowance returns 507. Reservations cover the export workspace only. Generated originals, legacy imports and backups require separate capacity limits. Monitor disk headroom. The worker deletes terminal exports seven days after creation or on explicit removal, then transactionally releases capacity. Billing operations and export tombstones survive. Cleanup and retries run only in their generation environment.

## Media contract

The Go dispatcher claims one shot at a time from studioExports. Each checkpoint normalizes to 24 fps, H.264, 16:9, 48 kHz mono PCM, 720p for live or 320×180 for simulation. End frames and short lines are padded. Long dialogue fails instead of cutting a word. Captions span the spoken shot, using cumulative integer milliseconds. They are not word-aligned. AAC encoding runs once at the end to avoid accumulating encoder delay. An interrupted lease becomes reclaimable after 12 minutes. Reopening a job recovers missing intermediate files from the selected takes. Lost originals require operator recovery. A retry does not buy replacements.

Before rollout read the [rollback notes](../deploy.md) and [validation record](../docs/implementation/LONGFORM.md).
