#!/usr/bin/env bash
set -euo pipefail
root=$(mktemp -d)
trap 'for pid in ${first:-} ${worker:-} ${server:-}; do kill "$pid" 2>/dev/null || true; done; wait; rm -rf "$root"' EXIT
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
