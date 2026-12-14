# EDIT02 — Render replacements under editorial locks

Status — planned. Requires [EDIT01](EDIT01.md).

## Implementation boundary

Render only affected unlocked shots to a candidate revision. Preserve old manifests and require new approval for changes outside the authorized budget.

## Starting points

Inspect services/animation/scripts/verify.cjs, scripts/probe.py, scripts/render.cjs and the planned review and repair code. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D02–D04, L03, U02–U03.

## Acceptance evidence

Reject a locked-shot replacement and stale approval. Kill one replacement attempt and verify the published episode and charge count remain unchanged.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
