# COST01 — Measure rendering throughput and cache savings

Status — planned. Requires [T12](T12.md).

## Implementation boundary

Benchmark the same approved clips at fixed resolutions with cold and warm caches and one, two and four workers. Separate simulation, raster, encoding and startup.

## Starting points

Inspect services/animation/benchmarks, scripts/probe.py and planned usage records. Paths shortened within the animation service are relative to services/animation. Keep extensions outside vendor where practical. See [design notes](../../research/06-ai-director.md), [code map](../CODE_MAP.md) and [acceptance cases](../../testing/EDGE_CASES.md) O04–O05, L04.

## Acceptance evidence

Record hardware, trial counts, percentiles, memory and worker seconds. Check that cached and uncached content matches. Mark unavailable GPU paths untested.

Record the fixture or revision, commands, actual results and remaining limitations. Update this file, PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md. Leave downstream work unstarted.
