# RUN30 — Validate thirty minutes and a mid-episode retake

Status — planned. Requires [RUN15](RUN15.md).

## Implementation boundary

Assemble a thirty-minute edit, revise one take in the middle and regenerate the affected region.

## Starting points

Inspect services/animation/scripts/movie.sh, scripts/probe.py and services/production-worker/README.md. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) L01–L04, J06.

## Acceptance evidence

Decode 43,200 frames at 24 fps before the edit. Confirm the new declared length, intact approvals and bounded open files. Report retake time and cost.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
