# RUN05 — Validate five minutes of varied scenes

Status — planned. Requires [CUT02](CUT02.md).

## Implementation boundary

Produce an offline five-minute episode at 24 fps using distinct scenes, dialogue edits, returning characters and object continuity.

## Starting points

Inspect services/animation/scripts/movie.sh, scripts/probe.py and services/production-worker/README.md. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) L01–L04, J06.

## Acceptance evidence

Decode 7,200 frames and check audio within one frame. Log wall time, CPU, memory, scratch, failures, review effort and corrections. Keep repeated stress footage separate.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
