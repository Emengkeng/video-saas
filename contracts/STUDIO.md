# From idea to movie

Start the [production API](PRODUCTIONS.md) and [storyboard worker](STORYBOARDS.md). Use a MongoDB replica set. Set GENERATION_MODE=simulate on the Go process and register test routes through the [generation API](GENERATION.md). Empty route lists allow manual planning only. The simulator produces fixtures. Screenshots use authorized example art from the local storyboard study.

From apps/saas/frontend run npm ci and npm run dev. Vite listens on port 4280 and proxies /api to localhost port 4290 by default. Set VITE_API_URL for a different development API. Sign in and open Home.

1. Write an idea, paste a script or choose a story starter. Start story opens an editable draft. The text travels in navigation state scoped to the current user, workspace and role. It stays out of the URL. Unsaved edits can be lost when leaving the editor.
2. Review the title and [suggested cast](CASTING.md). After editing the script, Find characters looks for more names. Select a portrait to choose a look, customize it or copy someone from My stories. Set a crowd as one group. Review the locations and optionally add [world details, family ties, looks, outfits and objects](WORLD.md). Continue to scenes saves these details as a series revision. It does not yet save the script.
3. Free drafts use blank lines to separate scenes. Long paragraphs can span multiple scenes. The Borrowed Light example includes three prepared scenes. Review the action and dialogue, and expand Scene details for timing, cast and camera choices. Save scenes stores the script and requests a storyboard. Use at most 75 scenes per chapter. To reuse a saved cast, open My stories → Characters and locations → Continue writing.
4. Owners can optionally request AI scene planning when enabled. Check price shows the expected price, maximum and expiry. Confirm separately before spending. In practice mode all credits and media are simulated. Open Review generated plan to edit the result.
5. Approve scenes for free. Choose a picture, clip or spoken line. Review commercial use and the optional spending limit. The service chooses the model and eligible alternatives. Confirm only after checking the maximum. A new request can incur another charge. Wait for support if billing needs review.
6. Reopen a scene to compare versions or download results. Edit story creates a new snapshot, keeping approved work intact. Choose [Make movie](EPISODES.md) to assemble selected clips. My movies holds episode downloads. Earlier standalone assemblies remain in My stories.

## Workspace reads

GET /api/series requires the same JWT and current tenant membership as the [storyboard API](STORYBOARDS.md). It returns the most recent 200 series and jobs and up to 1,000 takes, descending by MongoDB ObjectID. Lists are summaries with _id keys. Series include title and created. Jobs include mode, status, updated, approval, series reference and duration where available. No script or media is included.

Eligible owners receive a sorted voices list of eligible commercial aliases, environment, available credits and takes with state, request references, selected model, output filename and credit totals. Account voice mappings stay on the server. New characters cycle through available aliases. Without a list, drafts use default aliases such as voice1. Operators must configure compatible mappings before speech can be priced. Availability is checked again for each request. The optional board or series query parameter narrows takes. Quoted operations are excluded. A disabled environment or ineligible member sees off and no billing records. The generation service checks ownership again on confirmation and download. A balance read is informational. Concurrent jobs can change it.

The UI scopes cached requests to user, role and tenant, sends explicit tenant headers and drops inactive query entries. It polls for active jobs and takes. A failed refresh marks the last verified data stale and blocks new generation approval. Refresh after operator reconciliation. Use [screen evidence](../docs/design/CREATOR.md) for test commands and limitations.

Use [Story time and Actors](TIMELINE.md) for flashbacks, character knowledge, object handoffs and team portraits. The story order review is editable in drafts and read-only on saved boards.
