# EDIT01 — Trace dependencies after an edit

Status — planned. Requires [T13A](T13A.md).

## Implementation boundary

Index takes, rigs, wardrobe, timing, state and transition handles by shot. Calculate the affected set until unchanged state and timing converge.

## Starting points

Inspect services/animation/scripts/verify.cjs, scripts/probe.py, scripts/render.cjs and the planned review and repair code. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D02–D04, L03, U02–U03.

## Acceptance evidence

Change a line duration, then a costume. Compare the two invalidation sets. Verify unchanged scenes retain their hashes and private cache scope.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
