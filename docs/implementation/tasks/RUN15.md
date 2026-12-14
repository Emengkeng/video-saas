# RUN15 — Validate fifteen minutes and restart

Status — planned. Requires [RUN05](RUN05.md).

## Implementation boundary

Extend the approved sequence to fifteen minutes. Inject a worker loss near a scene boundary and resume.

## Starting points

Inspect services/animation/scripts/movie.sh, scripts/probe.py and services/production-worker/README.md. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) L01–L04, J06.

## Acceptance evidence

Decode 21,600 frames at 24 fps. Compare pre-crash hashes, charge records and audio alignment. Record resource peaks and continuity defects.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
