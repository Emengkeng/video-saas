# CUT02 — Checkpoint bounded assembly

Status — planned. Requires [CUT01](CUT01.md).

## Implementation boundary

Assemble in batches with bounded readers and scratch space. Persist validated chunk hashes, audio offsets and a restart cursor.

## Starting points

Inspect services/animation/scripts/movie.sh, scripts/probe.py and services/production-worker/README.md. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) L01–L04, J06.

## Acceptance evidence

Simulate full disk, corrupt middle chunk and crash before final rename. Resume from the last valid checkpoint and never publish an incomplete file.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
