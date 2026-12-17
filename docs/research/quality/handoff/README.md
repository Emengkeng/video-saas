# Borrowed Light • The handoff

A five-second isolated animation quality study. Watch [the handoff](../videos/Lantern-Handoff.mp4). After running check.py, Review.jpg shows all 120 frames in reading order. Frames are numbered from zero.

## Construction

The three-panel painted concept guided the shot. A generated forest plate is static. Each foreground drawing is built in draw.py with authored SVG curves and gradients. The characters use side-view head geometry, animated gaze, blinks, scarves and changes in eyebrow and mouth shape. Arm segments are calculated from the shoulder and wrist positions with an elbow bend constraint. The arm lengths and wrist shapes are stylized approximations. The lantern follows a single curve with both hands positioned relative to it during contact. Glow, fireflies and texture are composited separately. The SVGs in frames contain the editable foreground only. The original synthesized music, forest ambience and metal taps are made by score.py. No dialogue.

## Recreate

Use a fresh copy. Linux with Python 3.12, librsvg-2.so.2, FFmpeg with libx264 and AAC. Tested with numpy 2.3.5, Pillow 13.0.0 and scipy 1.17.0. From the extracted directory run these commands in order.

    python3 draw.py > motion.txt
    python3 check.py
    bash export.sh

For one frame run python3 draw.py 54. The full render must be run before check.py. Outputs can be overwritten. The background is included. No model access needed for replay.

## Findings

One local run took 17.97 seconds to generate 120 foreground drawings and composite and write the 1280 × 720 PNG frames. This excludes design, code authoring, background generation, checks, score and encoding. The H.264 video stream contains 120 frames at 24 fps and the AAC and video streams both run five seconds. FFmpeg decoded the export without errors.

motion.txt records frame, lamp x and y, distance from Tess's hand anchor to the handle anchor, and distance from Kai's palm anchor to the base anchor. Both distances were below 0.001 pixels together at frames 50–54. The largest movement of the lamp center between frames was 5.32 pixels. check.py also verifies 120 distinct SVGs, one named lantern group per frame and a lit pixel at the flame. These are geometry checks. They cannot verify the anatomy of individual fingers or the perceived weight of the lantern.

This is a handcrafted procedural shot, independent of the SaaS, CharAI and Blender. It demonstrates an alternative way to preserve the appearance of two characters in motion without running a generative video model. It does not automate turning arbitrary artwork into rigs. The drawing style is cleaner and flatter than the painted concept. The pose range is limited, the camera is fixed and the receiver supports the base with one hand. No feature-length performance or production price can be inferred.

Next validation target: reuse the same face, arm, cloth and grasp routines with a different prop and proportions. Measure correction time as well as render time before choosing a production approach.
