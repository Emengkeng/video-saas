# Production architecture

## Implemented locally

The [Story Bible](BIBLE.md) extends existing series snapshots with continuity notes and visual character profiles. The browser suggests a cast before Go validates and saves it.

The Go CLI writes immutable assembly requests to a Redis stream. A private Node 24 worker runs a small TypeScript adaptation of Toonflow's timeline code. It probes numbered files, sizes frames to the first clip, converts to 24 fps, pads missing audio with silence and renders an H.264/AAC MP4. Redis holds local request and result keys. The [message contract](../../contracts/README.md) specifies retry behavior.

The [LastSaaS production API](../../contracts/PRODUCTIONS.md) adds JWT and membership checks to both free assembly modes. Each MongoDB record embeds its pending dispatch and durable checkpoints. The relay and CLI share a single Redis publisher. Keep the local CLI private. The React/Vite frontend and full Bun editor are outside P02. [P03](../../contracts/STORYBOARDS.md) extends the outbox with storyboard requests and approved series references. The private operator CLI handles individual video and speech takes.

The [managed generation API](../../contracts/GENERATION.md) uses an independent Go dispatcher with durable MongoDB claims. It runs billable submissions outside database transactions and outside the Redis assembly retry path. The environment isolates test balances, routes and operations.

## Target application

1. The authenticated Go API verifies project membership, resolves immutable scene assets, quotes integer credits and stores the job and outbox entry in one MongoDB transaction. Keep LastSaaS and MongoDB to avoid an unrelated database migration.
2. An outbox relay publishes a job reference. Separate consumer groups by capability. Use Redis Streams for durable handoff with redelivery and use HTTP for short control requests. Pub/Sub can carry disposable UI hints. The UI reloads state from Go after reconnect.
3. Private adapters fetch authorized inputs. Use versioned object storage in production and local scratch per attempt. Keep raw video, secrets and prompts out of queues. No worker needs public inbound access.
4. Go records results and schedules dependencies. Bound concurrency by provider and tenant. Persist the provider operation ID before polling. Reconcile uncertain submissions before trying another provider. A retry cannot authorize a second customer charge.
5. Render chapters independently, then assemble approved chapters. Cache by content digest, model, voice, settings and asset revisions. Invalidate dependent shots when inputs change. Preserve approved takes and allow individual retakes.

## Engine boundaries

The [directed workflow](ENGINES.md) uses ViMax for camera planning, AIDrama for dialogue preparation and Toonflow for timeline assembly. Expand each adapter within that role. OpenAI can direct shots. fal renders short clips, and ElevenLabs synthesizes recorded lines for operator-controlled takes. Avoid a second billing system or shared engine database. No model weights are bundled. Review model terms for worldwide output distribution before use.

## Release evidence

Measure generation time, rejected takes, API cost per usable minute, audio drift and completion after interruption. Human review covers voice, acting, framing and continuity across scene cuts. Export duration alone cannot establish production quality.

[Studio](../../contracts/STUDIO.md) uses React Router and TanStack Query inside LastSaaS. The authenticated client loads summaries before individual revisions. Go remains responsible for all pricing, holds and media access. The browser can select and download takes. [Episode assembly](../../contracts/EPISODES.md) freezes managed take IDs in MongoDB and processes local FFmpeg checkpoints in Go. Redis handles the existing storyboard and trusted import paths. The export dispatcher performs no billable work.
