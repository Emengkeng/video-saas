#!/usr/bin/env bash
set -euo pipefail
root=$(mktemp -d)
trap 'for pid in ${stages:-} ${first:-} ${worker:-} ${server:-}; do kill "$pid" 2>/dev/null || true; done; wait; rm -rf "$root"' EXIT
port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
export REDIS_ADDR=127.0.0.1:$port REDIS_URL=redis://127.0.0.1:$port MEDIA_ROOT=$root
redis-server --bind 127.0.0.1 --port "$port" --save '' --appendonly no --dir "$root" >"$root/redis.log" &
server=$!
(cd services/orchestrator && go build -o "$root/submit" .)
kill -0 "$server"
dir=$root/demo/cut1
mkdir -p "$dir"
ffmpeg -v error -f lavfi -i color=c=blue:s=320x180:r=24:d=1 -c:v libx264 "$dir/0.mp4"
ffmpeg -v error -f lavfi -i color=c=red:s=160x120:r=24:d=1 -f lavfi -i sine=duration=1 -c:v libx264 -c:a aac "$dir/1.mp4"
# Simulate a worker that claimed a job and crashed before acknowledging it.
r(){ redis-cli -p "$port" --raw "$@"; }
r XGROUP CREATE video:v1:assemble toonflow-v1 0 MKSTREAM >/dev/null
"$root/submit" demo cut1 2 &
first=$!
r XREADGROUP GROUP toonflow-v1 stopped COUNT 1 BLOCK 5000 STREAMS video:v1:assemble '>' >/dev/null
entry=$(r XRANGE video:v1:assemble - + | head -1)
r XCLAIM video:v1:assemble toonflow-v1 stopped 0 "$entry" IDLE 65000 JUSTID >/dev/null
node services/toonflow/worker.ts >"$root/worker.log" 2>&1 &
worker=$!
submit(){ timeout 25 "$root/submit" "$@" || { cat "$root/worker.log" >&2; return 1; }; }
submit demo cut1 2
wait "$first"
unset first
if timeout 5 "$root/submit" demo cut1 1; then exit 1; fi
test "$(redis-cli -p "$port" XLEN video:v1:assemble)" = 1
test "$(redis-cli -p "$port" XLEN video:v1:results)" = 1
ffprobe -v error -show_streams -show_format -of json "$dir/movie.mp4" | python3 -c '
import json,sys
d=json.load(sys.stdin)
assert {s["codec_type"] for s in d["streams"]}=={"audio","video"}
assert abs(float(d["format"]["duration"])-2)<0.05'
if timeout 15 "$root/submit" other cut1 2; then exit 1; fi
test "$(redis-cli -p "$port" GET video:v1:other:cut1:result)" = failed
test "$(redis-cli -p "$port" --raw XPENDING video:v1:assemble toonflow-v1 | head -1)" = 0
echo "Assembly, recovery, deduplication and tenant separation passed"

stages=""
for stage in plan dialogue cut; do
  node services/toonflow/worker.ts "$stage" >"$root/$stage.log" 2>&1 &
  stages="$stages $!"
done
edit=$root/demo/edit
mkdir "$edit"
cp "$dir"/[01].mp4 "$edit"
echo '[{"clip":1,"camera":4,"dialogue":true},{"clip":0,"camera":4,"dialogue":false}]' >"$edit/shots.json"
ffmpeg -v error -f lavfi -i sine=frequency=880:duration=0.4 -ar 24000 -c:a pcm_s16le "$edit/1.wav"
submit demo edit 2 --directed || { cat "$root"/{plan,dialogue,cut}.log; exit 1; }
submit demo edit 2 --directed
if timeout 5 "$root/submit" demo edit 2; then exit 1; fi
for stage in plan dialogue cut; do
  test "$(r XLEN video:v1:$stage)" = 1
  test "$(r GET video:v1:demo:edit:$stage:result)" = done
done
python3 - "$edit" <<'PY'
import json, pathlib, subprocess, sys, wave, array
folder=pathlib.Path(sys.argv[1])
assert json.loads((folder/'plan.json').read_text())['cameras']==[{'idx':4,'active_shot_idxs':[0,1]}]
with wave.open(str(folder/'1.voice.wav')) as voice:
    assert voice.getnframes()==24000
def decode(*args):
    return subprocess.check_output(['ffmpeg','-v','error','-i',str(folder/'movie.mp4'),*args,'-'])
samples=array.array('h',decode('-ac','1','-ar','24000','-f','s16le'))
assert 47000<len(samples)<49000
assert sum(a<0<=b for a,b in zip(samples[:7200],samples[1:7201])) in range(259,270)
assert max(map(abs,samples[14000:20000]))<100
pixels=decode('-vf','fps=1,scale=1:1','-pix_fmt','rgb24','-f','rawvideo')
assert pixels[0]>pixels[2] and pixels[3]<pixels[5]
PY
mkdir "$root/demo/bad"
echo '[{"clip":0,"camera":0,"dialogue":true}]' >"$root/demo/bad/shots.json"
cp "$dir/0.mp4" "$root/demo/bad/"
if timeout 10 "$root/submit" demo bad 1 --directed; then exit 1; fi
test "$(r GET video:v1:demo:bad:dialogue:result)" = failed
test "$(r XLEN video:v1:cut)" = 1
echo "Directed order, camera reuse, dialogue override, retries and failure gating passed"
