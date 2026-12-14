# WORK02 — Isolate one render attempt

Status — planned. Requires [WORK01](WORK01.md).

## Implementation boundary

Create a per-attempt workspace with pinned assets and trusted code. Run one bounded local renderer with network disabled and controlled arguments.

## Starting points

Inspect contracts/production-request.v2.schema.json, contracts/production-result.v2.schema.json, services/production-worker/README.md and services/animation/scripts/probe.py. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) J01–J07, S01–S03.

## Acceptance evidence

Run two tenants with identical filenames. Exercise path escape, plugin injection, timeout and cancellation. Verify cleanup and isolation.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
