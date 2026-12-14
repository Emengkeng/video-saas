# COST02 — Calculate cost per accepted minute

Status — planned. Requires [COST01](COST01.md).

## Implementation boundary

Combine worker time, storage, transfer, repair, provider receipts, art amortization and human review. Separate measured usage from assumed unit prices.

## Starting points

Inspect services/animation/benchmarks, scripts/probe.py and planned usage records. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) O04–O05, L04.

## Acceptance evidence

Reconcile a failed attempt, cache hit and retake. Avoid double counting concurrent workers or billing twice. Report a zero-accepted-minute run without division by zero.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
