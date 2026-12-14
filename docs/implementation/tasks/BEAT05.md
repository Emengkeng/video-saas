# BEAT05 — Commit ownership at the handoff marker

Status — planned. Requires [BEAT04](BEAT04.md).

## Implementation boundary

Separate visual grips from the authoritative owner. Transfer once at a shared tick and export the incoming owner for the next scene.

## Starting points

Inspect services/animation/proof-of-concept/story.json, proof-of-concept/compile.py and scripts/verify.cjs. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04.

## Acceptance evidence

Replay B frames 375–379. Permit overlapping grips and require one owner and one visible lantern. Reject a second give by the old owner and a contradictory F entry.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
