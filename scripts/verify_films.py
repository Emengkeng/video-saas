"""Verify archived experimental outputs. Run from any directory with Python 3."""
from pathlib import Path
from fractions import Fraction
import hashlib, json, subprocess, sys

folder = Path(__file__).resolve().parents[1] / 'docs/research/quality'
expected = {
    'Borrowed-Light.mp4': (1280, 720, 34),
    'Lantern.mp4': (640, 360, 15),
    'Comparison.mp4': (1280, 808, 8),
    'Lantern-Handoff.mp4': (1280, 720, 5),
    'Moonfall.mp4': (1280, 720, 20),
}
hashes = dict(line.split()[::-1] for line in (folder/'SHA256SUMS').read_text().splitlines())
for name, (width, height, seconds) in expected.items():
    path = folder/'videos'/name
    if hashlib.sha256(path.read_bytes()).hexdigest() != hashes['videos/'+name]:
        sys.exit('Checksum mismatch for '+name)
    if '--hash-only' in sys.argv:
        continue
    streams = json.loads(subprocess.check_output([
        'ffprobe','-v','error','-show_streams','-of','json',path]))['streams']
    by_type = {s['codec_type']:s for s in streams}
    v, a = by_type['video'], by_type['audio']
    if (len(streams) != 2 or v['codec_name'] != 'h264' or a['codec_name'] != 'aac'
            or (v['width'],v['height']) != (width,height) or Fraction(v['avg_frame_rate']) != 24
            or int(v['nb_frames']) != seconds*24
            or any(abs(float(s['duration'])-seconds) > 1/24 for s in streams)):
        sys.exit('Unexpected media properties for '+name)
    subprocess.run(['ffmpeg','-v','error','-xerror','-i',path,'-f','null','-'],check=True)
    print('Decoded',name,seconds,'seconds')
print('Five archive checksums match')
