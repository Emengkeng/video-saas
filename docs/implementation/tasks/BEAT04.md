# BEAT04 — Compile trusted actions and replay them

Status — planned. Requires [BEAT03](BEAT03.md).

## Implementation boundary

Translate approved beats through fixed emitters into the existing runtime. Keep paths, plugin names and action implementations under server control. Preserve authored demo mode.

## Starting points

Inspect services/animation/proof-of-concept/story.json, proof-of-concept/compile.py and scripts/verify.cjs. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/04-animation-and-action-system.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04.

## Acceptance evidence

Compare event lists and sampled SVG hashes after reordering keys and seeking backwards. Exercise quotation marks and newlines in speech without creating any extra commands.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
