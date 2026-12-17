# Animation evidence · 14 December 2026

**17 December update.** See the [quality review and videos](quality/README.md) and [research plan](quality/PLAN.md). The following 14 December evidence predates the pause.

The earlier comparison cloned 14 repositories. [Pinned source lines](source-index.md) and [revisions](pins.txt) are historical evidence. The active runtime is the CharAI subset in services/animation. [Actions](04-animation-and-action-system.md), [rigging](05-character-generation-and-rigging.md) and [direction](06-ai-director.md) are engineering research, not implemented API guarantees.

Borrowed Light exported 816 frames, 34 seconds, 720p24 with matching audio. In the original shared CPU environment the two-scene parallel export took 80.254 seconds with prepared speech. Pose-only repetition across 72,000 timestamps took 14.85 seconds. Extrapolating the short gives roughly 118 minutes for 50 minutes of similar footage. No 50-minute film or GPU benchmark was completed. No paid services were called.

See [raw measurements](../../services/animation/benchmarks/measurements.csv) and [projections](../../services/animation/benchmarks/projections.csv). A/C/G correspond to plain solo, plain pair and detailed forest. Ratios include SVG, raster and separate encoding of 12-frame samples, excluding startup. Parallel trials used 48 frames per process. CPU costs in projections use an illustrative $0.000027428 per task second. Measure sustained workloads, labor and licensing before setting prices.

Original upstream tests passed for CharAI (312), animeStudio director (171), OpenBone runtime (153) and selected Rigby2D tests (41). These are separate from this repository's checks. CartoonAI exported two shots with snapshot discrepancies. Godot graphical export and PixiJS pixel validation were not established.
