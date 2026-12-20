# Quick Create and Studio

Start the [production API](PRODUCTIONS.md) and [storyboard worker](STORYBOARDS.md). Use a MongoDB replica set. Set GENERATION_MODE=simulate on the Go process and register test routes through the [generation API](GENERATION.md). Empty route lists allow manual planning only. The simulator produces fixtures. Screenshots use authorized example art from the local storyboard study.

From apps/saas/frontend run npm ci and npm run dev. Vite listens on port 4280 and proxies /api to localhost port 4290 by default. Set VITE_API_URL for a different development API. Sign in and select Dashboard → Studio → Quick Create.

1. Write the script or choose Try an example. Give each character and location a stable ID. Use the configured voice references. Save the references. This creates a series revision. Draft text is held in memory until submitted. Leaving the editor can discard unsaved work.
2. Write shots manually or choose Generate a shot plan. Owners can review and approve one quote at a time. For a generated plan, open Review generated plan, check the script and adjust the shots. Build storyboard submits the reviewed manual plan. Reopen plans later from Saved references.
3. Check sequence, dialogue and timings. Approve the storyboard, then select a shot, output, quality preference, commercial use and a whole-credit limit. Review the ordered alternatives and maximum hold. Confirm separately. An uncertain charge requires review. A new quote for an intentional retake can incur another charge.
4. The URL preserves board and shot selection across reloads. Switch between takes to compare or download a result. Revise story creates a new reference revision and storyboard. Existing versions retain their approvals. Completed P02 assemblies can be downloaded from Recent productions. Select [Assemble episode](EPISODES.md) on an approved board to combine settled takes.

## Workspace reads

GET /api/series requires the same JWT and current tenant membership as the [storyboard API](STORYBOARDS.md). It returns the most recent 200 series and jobs and up to 1,000 takes, descending by MongoDB ObjectID. Lists are summaries with _id keys. Series include title and created. Jobs include mode, status, updated, approval, series reference and duration where available. No script or media is included.

Eligible owners also receive environment, available credits and takes with state, request references, selected model, output filename and credit totals. The optional board or series query parameter narrows takes. Quoted operations are excluded. A disabled environment or ineligible member sees off and no billing records. The generation service checks ownership again on confirmation and download. A balance read is informational. Concurrent jobs can change it.

The UI scopes cached requests to user, role and tenant, sends explicit tenant headers and drops inactive query entries. It polls for active jobs and takes. A failed refresh marks the last verified data stale and blocks new generation approval. Refresh after operator reconciliation. Use [screen evidence](../docs/design/P05.md) for test commands and limitations.
