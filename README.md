# AI-directed 2D movie studio

Build recurring animated series from reusable characters, actions, sets and voices. The director plans shots and performances. A deterministic runtime evaluates them at frame time. Generative video is optional and outside the core path.

**Working today** — a local 34-second short, nine scene fixtures, reusable characters, timed dialogue, a lantern exchange, camera control, CPU rendering and FFmpeg assembly. The story and direction are authored. Automatic story direction, arbitrary image rigging, SaaS integration and 50-minute production remain unverified.

## Render Borrowed Light

Use Linux, Node 24, Python 3.12, Bash and FFmpeg with Flite, libx264, AAC and ffprobe. No model keys or database needed.

~~~sh
make verify
make animation-install
make animation-test
make demo
~~~

Watch `services/animation/outputs/Borrowed-Light.mp4`. See [renderer setup](services/animation/README.md) for story editing, voice regeneration and benchmarks. Use only trusted local fixtures.

## Development

Start at [the handoff](docs/START_HERE.md). Follow [one task](docs/ai/IMPLEMENT_ONE_TASK.md) from [the roadmap](docs/implementation/ROADMAP.md). [Project state](PROJECT_STATE.json) tracks evidence and dependencies.

| Component | Responsibility |
| --- | --- |
| apps/saas | Adopted LastSaaS Go, React/Vite and MongoDB application. Account and billing foundation |
| services/animation | Pinned CharAI runtime, demo compiler, local speech and rendering |
| services/production-worker | Private worker design. No live queue consumer yet |
| contracts | Versioned draft worker messages |
| docs/research | Source snapshots, performance evidence and action design |
| archive/vimax | Historical source only. No runtime dependency or required provider account |

[Architecture](docs/architecture/SYSTEM.md) · [Tests](docs/testing/STRATEGY.md) · [Attribution](THIRD_PARTY_NOTICES.md) · [Deployment status](deploy.md)
