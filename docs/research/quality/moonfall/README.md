# Moonfall — The Cedar Pass

Original 20-second animation experiment. Watch [Moonfall](../videos/Moonfall.mp4). Running verify.py generates Shots.jpg. Contains bright flashes at the blade contacts.

Run in a fresh Linux directory with Python 3.12, NumPy 2.3.5, Pillow 13.0, SciPy 1.17, librsvg-2.so.2 and FFmpeg with H.264 and AAC. From this folder run the following commands.

    python3 film.py
    python3 verify.py
    bash encode.sh

film.py draws 480 frames with four local processes. For a single frame try python3 film.py 297. The included AI-painted forest is the static environment. Characters, scarf motion, screen direction, hand positions, blade angles and shot timings are authored in film.py. sound.py synthesizes the score and effects offline. No network calls needed. Rebuilding overwrites outputs.

The blade test approximates the two edges as straight segments between distances 18 and 172 from each grip. It finds continuous projected contact from frame 297 through 410 (zero based). Sparks use the calculated intersection during bursts. The choreography is scripted and uses stylized joint and foot motion. The blade poses do not enforce rigid-body constraints. Small slips, sleeve overlaps, a simplified grip change during the draw and limited facial angles remain. No voice or dialogue in this shot.

One local video frame generation pass took 18.47 seconds, excluding design, background generation, soundtrack and encoding. The final 1280 × 720 H.264 stream decodes at 24 fps for 20 seconds with matching 20-second AAC duration. This is a standalone visual test, separate from the SaaS code. It does not measure full episode automation or cost.
