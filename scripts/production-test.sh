#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'for pid in ${mongo:-} ${redis:-}; do kill "$pid" 2>/dev/null || true; done; wait; rm -rf "$tmp"' EXIT
read -r TEST_MONGO_PORT TEST_REDIS_PORT < <(python3 - <<'PY'
import socket
sockets=[socket.socket(),socket.socket()]
for s in sockets: s.bind(("127.0.0.1",0))
print(*(s.getsockname()[1] for s in sockets))
PY
)
export TEST_MONGO_PORT TEST_REDIS_PORT
mongod --nounixsocket --setParameter diagnosticDataCollectionEnabled=false --replSet test --dbpath "$tmp" --bind_ip 127.0.0.1 --port "$TEST_MONGO_PORT" --logpath "$tmp/mongo.log" --wiredTigerCacheSizeGB 0.25 &
mongo=$!
redis-server --bind 127.0.0.1 --port "$TEST_REDIS_PORT" --save '' --appendonly no --dir "$tmp" >"$tmp/redis.log" &
redis=$!
sleep 1
kill -0 "$mongo" || { tail "$tmp/mongo.log"; exit 1; }
kill -0 "$redis"
cd apps/saas/backend
go test -count=1 -tags=integration -v ./internal/production
