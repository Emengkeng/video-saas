"""Recreate the committed demo takes using local Flite, no provider needed."""
import json
import pathlib
import subprocess
import tempfile
import wave

root = pathlib.Path("proof-of-concept")
rate = 24000
story = json.loads((root / "story.json").read_text())
lines = json.loads((root / "lines.json").read_text())
samples = bytearray(rate * 2 * sum(s["duration"] for s in story["scenes"]))
previous = 0
with tempfile.TemporaryDirectory() as work:
    target = pathlib.Path(work) / "take.wav"
    for start, duration, text, actor, key in lines:
        voice = story["cast"][actor][1]
        if voice not in ("slt", "rms"):
            raise ValueError("unsupported demo voice")
        source = pathlib.Path(work) / "speech.txt"
        source.write_text(text)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
                        f"flite=textfile=speech.txt:voice={voice}", "-ar", str(rate),
                        "-ac", "1", "take.wav"], cwd=work, check=True)
        with wave.open(str(target)) as take:
            data = take.readframes(take.getnframes())
        pos = 2 * round(start * rate)
        if len(data) != 2 * round(duration * rate) or pos < previous or pos + len(data) > len(samples):
            raise ValueError(f"{key} differs from approved timing. Regenerate cues with the local compiler.")
        previous = pos + len(data)
        samples[pos:previous] = data
with wave.open(str(root / "mix.wav"), "wb") as mix:
    mix.setparams((1, 2, rate, 0, "NONE", ""))
    mix.writeframes(samples)
