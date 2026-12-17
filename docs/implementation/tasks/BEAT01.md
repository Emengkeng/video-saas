# BEAT01 — Define the versioned beat schema

Status — planned and deferred during the [implementation pause](../../research/quality/PLAN.md). Requires [A00](A00.md).

## Implementation boundary

Define a closed JSON Schema for actor, scene, prop and take IDs plus walk, look, speak and give. Use integer ticks with a declared rate. Add two short fixture scenes based on B and F. No renderer changes.

## Fixture contract

Use a version discriminant and stable beat IDs. Define the timeline origin as scene-local zero and express times as nonnegative integer ticks at 48,000 Hz. Use bounded integer duration and an exclusive end tick. Reject undeclared properties at each object level. Specify separate allowed fields per verb. A speak beat references a take ID and a give beat identifies both actors and the prop.

Deliver the schema, positive and negative fixtures and a local validation command under services/animation. Keep this creative input separate from the v2 worker envelope. Leave ID resolution to BEAT02 and cross-beat checks to BEAT03. The existing demo stays runnable.

## Starting points

Inspect services/animation/proof-of-concept/story.json, proof-of-concept/compile.py and scripts/verify.cjs. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04.

## Acceptance evidence

Validate both fixtures with a standards-compliant validator. Reject extra keys, negative or fractional ticks, missing partners, unknown verbs and raw action strings. Treat dialogue as data. Report the failing JSON path.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
