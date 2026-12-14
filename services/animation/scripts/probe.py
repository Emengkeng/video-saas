import json
import subprocess
import sys
from pathlib import Path

path = sys.argv[1]
info = json.loads(subprocess.check_output([
    'ffprobe', '-v', 'error', '-show_streams', '-of', 'json', path
]))
streams = {s['codec_type']: s for s in info['streams']}
v, a = streams['video'], streams['audio']
secs = sum(s['duration'] for s in json.loads(Path('proof-of-concept/story.json').read_text())['scenes'])
if (v['width'], v['height'], v['r_frame_rate'], int(v['nb_frames'])) != (1280, 720, '24/1', secs * 24):
    raise ValueError('unexpected movie format or frame count')
if any(abs(float(s['duration']) - secs) > 1/24 for s in (a, v)):
    raise ValueError('stream duration mismatch')
subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', path, '-f', 'null', '-'], check=True)
print('Verified', secs, 'seconds of audio and', v['nb_frames'], 'frames')
