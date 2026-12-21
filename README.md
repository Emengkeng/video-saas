# Video SaaS

A studio for recurring drama series and 10–60 minute films. Go coordinates production through Redis Streams. The first working feature joins local MP4 shots into a chapter using a TypeScript worker adapted from Toonflow and FFmpeg.

**Current status** — the [authenticated production API](contracts/PRODUCTIONS.md) accepts approved revisions, tracks assembly in MongoDB and serves completed films to current tenant members. [Series and storyboard planning](contracts/STORYBOARDS.md) supports manual edits and [managed generation](contracts/GENERATION.md) with quotes, caps and credit settlement. Live calls are off by default. Long-form continuity, publishing rights and cost per usable minute remain open.

[Start a story](contracts/STUDIO.md) with an idea, a script or an illustrated example. See [the desktop and phone walkthrough](docs/design/CREATOR.md).

Review [automatic casting and character profiles](contracts/CASTING.md). See the [portrait gallery and editor](docs/design/CASTING.md).

Start with the [guided review](docs/design/GUIDED.md). Set up the [story world, family and props](contracts/WORLD.md). See [desktop and phone examples](docs/design/WORLD.md).

[Assemble episodes](contracts/EPISODES.md) with selected takes. View the [movie editor](docs/design/CREATOR.md) and [10/30/60-minute test results](docs/implementation/LONGFORM.md). Tests used synthetic media. For P19, follow the [single-provider pilot](docs/implementation/PILOT.md) or copy the [new Codex session prompt](docs/implementation/PILOT_PROMPT.md).

## Run the local pipeline

Use Linux, Go 1.25.5+, Node 24, npm, Redis 7 with redis-cli, FFmpeg with libx264 and AAC, ffprobe, Python 3.10+, Bash, Make and GNU timeout.

```sh
make install
make verify
make smoke
```

The smoke test uses a private temporary Redis server, two generated clips and no API keys. It simulates an abandoned job, checks duplicate requests and verifies that a different tenant cannot reuse the first tenant's input.

With MongoDB 7 mongod on PATH, run `make production-test` to exercise the API against a temporary replica set and real Redis workers.

## Assemble your own clips

Use a dedicated local Redis instance on 127.0.0.1:6379. From the repo root, start the worker in one terminal.

```sh
MEDIA_ROOT="$PWD/runtime" node services/toonflow/worker.ts
```

In another terminal, copy trusted clips into a fresh job directory and submit the clip count.

```sh
mkdir -p runtime/studio/episode01
cp /path/to/first.mp4 runtime/studio/episode01/0.mp4
cp /path/to/second.mp4 runtime/studio/episode01/1.mp4
(cd services/orchestrator && go run . studio episode01 2)
ffprobe runtime/studio/episode01/movie.mp4
```

Keep inputs immutable. Give each edit a new job ID. The CLI is for trusted local operators. Never expose it to customers.

## Project map

- [Start here](docs/START_HERE.md) · [Roadmap](docs/implementation/ROADMAP.md) · [Handoff](docs/implementation/HANDOFF.md)
- [Architecture](docs/architecture/SYSTEM.md) · [Redis messages](contracts/README.md) · [Operations](deploy.md)
- [LastSaaS application](apps/saas) · [Go submitter](services/orchestrator) · [Toonflow worker](services/toonflow)
- [Third-party notices](THIRD_PARTY_NOTICES.md) · [Previous research and films](https://github.com/Emengkeng/video-saas/tree/bc23870425b9140ff8bf2a01d7872d72efd0469b/docs/research/quality)

## Run a directed cut with ViMax, AIDrama and Toonflow

Use [the directed workflow](docs/architecture/ENGINES.md) to set shot order, group cameras and replace selected soundtracks with recorded dialogue. Go coordinates each worker over Redis Streams. These are focused source adaptations. The provider adapters cover planning, images, motion and speech. [Episode assembly](contracts/EPISODES.md) supports batch dialogue, optional lip-sync and subtitled exports with separate SRT files.

Review [story order and digital actors](contracts/TIMELINE.md) and [screen examples](docs/design/TIMELINE.md).
