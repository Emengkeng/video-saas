# CAM03 — Schedule transitions, depth and lighting

Status — planned. Requires [CAM02](CAM02.md).

## Implementation boundary

Place cut and fade handles on the timeline. Resolve approved foreground layers, occlusion and light variants without changing scene duration.

## Starting points

Inspect services/animation/proof-of-concept/lines.json, test-scenes/B.char, test-scenes/F.char and test-scenes/G.char, vendor/char/src/stage.js. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) D01–D04, M01.

## Acceptance evidence

Render forest to dawn and confirm one lantern glow, readable faces, no exposed set edges and no audio offset across the cut.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
