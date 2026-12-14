# CUT01 — Normalize a timed edit manifest

Status — planned. Requires [T13B](T13B.md).

## Implementation boundary

Validate shot order, frame counts, transitions, codec, color, sample rate and channel layout. Normalize incompatible segments before concatenation.

## Starting points

Inspect services/animation/scripts/movie.sh, scripts/probe.py and services/production-worker/README.md. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) L01–L04, J06.

## Acceptance evidence

Mix frame rates and codecs, verify frame boundaries and reject truncated clips. Test a dissolve without counting overlap twice.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
