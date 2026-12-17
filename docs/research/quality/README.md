# Animation quality review • 17 December 2026

**Decision — keep product development paused.** The user's assessment after viewing Moonfall was “No way close to what we want but good.” They want the animation to meet the target before building the product. None of these clips has been accepted as the production standard. The [research plan](PLAN.md) describes the next experiment and how to record a decision.

## Watch the evidence

These are the actual H.264/AAC exports at 24 fps. Open the MP4 and choose Download raw file if GitHub does not play it inline. In a local checkout use the paths below. Start with the last two, then compare the earlier work.

| Film | Duration and dimensions | What to look for |
| --- | --- | --- |
| [Borrowed Light](videos/Borrowed-Light.mp4) | 34 s • 1280 × 720 | Authored CharAI pilot. Dialogue, changing camera, object exchange and a second scene. Approximate mouth cues and temporary shared grips. |
| [Lantern](videos/Lantern.mp4) | 15 s • 640 × 360 | Seconds 2–17 of scene B. Imported character strokes into Blender Grease Pencil and composited 180 drawings over the original environment. Inspect whether the outlines improve the acting. |
| [Four-way comparison](videos/Comparison.mp4) | 8 s • 1280 × 808 | Top left is the original, top right Blender, bottom left RIFE, bottom right ink and lighting. Pause around 2.08 s and 4.92 s to inspect face distortion during camera changes. |
| [Lantern handoff](videos/Lantern-Handoff.mp4) | 5 s • 1280 × 720 | New authored vectors over a painted background. Frames 50–54 align both hand anchors. Watch Tess release the handle and Kai change expression. No speech. |
| [Moonfall — The Cedar Pass](videos/Moonfall.mp4) | 20 s • 1280 × 720 | Original duel. Inspect eye acting at 3–7 s, draw and footwork at 8–12 s, blade contact at 12.38 s, reaction and separation at 15–20 s. Contains flashes. |

## What was actually achieved

- **Pilot.** [The runnable demo](../../../services/animation/README.md) generates the first film. The director and story are authored. See the [original measurements](../README.md).
- **Blender and interpolation.** The Blender 4.3.2 import/render pass took 9.54 s for 180 isolated drawings. Preparation took 24.10 s separately. A second render of the editable timeline differed in 454 pixel locations over 28 drawings. Whole-scene import lost gradient detail. RIFE 4.25 lite predicted 48 withheld midpoints in 6.32 s of CPU calls. Changed-pixel mean absolute RGB error was 16.59 against 25.41 for holding and 21.13 for averaging. Visible failures survived the better mean. The sample ended before the handoff when automatic review stopped inference over attempted outbound telemetry. No further inference ran. Do not assume private-data safety or model clearance. Only the final videos of these two tests are archived here.
- **[Handoff source](handoff/README.md).** A painted static plate, custom SVG poses and procedural score. One local PNG generation pass took 17.97 s for 120 frames. Hands share a programmed anchor. The visual design and rig were authored specifically for these two characters.
- **[Moonfall source](moonfall/README.md).** A painted static forest, separate SVG fighters, programmed camera and arm targets, synthesized sound. One four-process PNG pass took 18.47 s for 480 frames. Projected blade segments cross on frames 297–410. The fight is choreographed. Contact sparks do not demonstrate autonomous physics. Watch for sliding, stiff poses, simplified grips, limited angles and the long held block.

These timings come from different workloads. They exclude significant design labor, retries and some processing stages. Do not infer accepted minutes per dollar or a 50-minute production time. No integrated workflow converts arbitrary artwork into this animation.

## Recheck

Run `make verify` at the root for project state, links, hashes and contracts. Run `make verify-films` with FFmpeg and ffprobe for full decoding, stream timing and frame counts. Neither command approves artistic quality. For manual review, watch at normal speed first, then inspect frames around contact. Record any inability to view or hear the actual clip.
