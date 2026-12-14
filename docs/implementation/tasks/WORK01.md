# WORK01 — Validate a leased scene request

Status — planned. Requires [T05](T05.md).

## Implementation boundary

Resolve the v2 digest against the current tenant, approved plan and attempt lease before staging inputs. Use the full contract validator.

## Starting points

Inspect contracts/production-request.v2.schema.json, contracts/production-result.v2.schema.json, services/production-worker/README.md and services/animation/scripts/probe.py. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) J01–J07, S01–S03.

## Acceptance evidence

Reject a cross-tenant digest, old epoch, v1 job, changed FPS and unapproved asset. Confirm that invalid requests start no process.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
