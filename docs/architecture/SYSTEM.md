# Production design

The current local path compiles authored scenes, evaluates CharAI poses into SVG, rasterizes on CPU using Sharp and streams frames to FFmpeg. A master PCM track and Rhubarb cues align dialogue. The application below is planned.

1. React/Vite submits an episode brief through the existing tenant-scoped Go application. Resolve the show version, allowed actions, voice consent, budget and approved assets in MongoDB.
2. A director proposes high-level typed beats. Validate a closed schema and capability list. Reject unknown actors, executable code, free-form paths and unsupported contact. Lock speech takes before final timing. Convert scene clocks to integer sample ticks.
3. Compile state transitions in narrative order. Freeze entry and exit snapshots, including ownership, wardrobe, positions and environment changes. Plans and approvals are immutable. A changed exit state invalidates dependants until state and timing converge.
4. Reuse existing credit and job specifications. Reserve against approved quotes, write an outbox in the same transaction, enqueue opaque references through Redis/Asynq. Use attempt leases and fencing. Local rendering runs directly from running to validating. Optional external providers require durable receipts and reconciliation.
5. A private worker stages pinned assets, starts a bounded Node process per isolated workspace and streams to FFmpeg. No arbitrary user JavaScript. Schedule independent shots in parallel after planning. Cache by tenant, inputs, renderer, asset hashes, cues, state, seed, frame rate and resolution. Validate bytes, frame count and duration before committing.
6. Compose in edit order, mix audio once, track progress by validated frames and publish private signed downloads. Redo only changed shots and transition handles. Meter authorized output once and measure total worker cost including retries.

Start with CPU workers. Scale by queue work and tenant caps. Add GPU capacity only after measured benefit. Keep one animation runtime per production. The original business database remains MongoDB to avoid dual ownership and unnecessary migration.
