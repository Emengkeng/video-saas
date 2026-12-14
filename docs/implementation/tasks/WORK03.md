# WORK03 — Validate and publish a scene result

Status — planned. Requires [WORK02](WORK02.md).

## Implementation boundary

Probe and decode the temporary result, match timing and dimensions, then commit the content hash under a fresh lease check.

## Starting points

Inspect contracts/production-request.v2.schema.json, contracts/production-result.v2.schema.json, services/production-worker/README.md and services/animation/scripts/probe.py. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) J01–J07, S01–S03.

## Acceptance evidence

Reject truncated video, missing audio when required, mismatched duration and an expired lease. Retry after upload without publishing twice.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
