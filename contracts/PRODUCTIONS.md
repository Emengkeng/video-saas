# Authenticated production API

For storyboard jobs see the [series API](STORYBOARDS.md). P02 accepts free assembly of reviewed internal assets. The authenticated user must be an active member of the selected tenant for each request. Jobs and files are shared within a tenant. Access keys, direct file paths, custom commands, generation options and uploads are unsupported.

## Enable locally

Use the [root prerequisites](../README.md) and an initialized [LastSaaS development environment](../apps/saas/README.md). Use a private MongoDB database and standalone Redis 7. Keep the media folder outside the static site. From the repository root, set the following variables for both backend and workers.

```sh
export MEDIA_ROOT="$PWD/runtime"
mkdir -p "$MEDIA_ROOT"
export REDIS_URL=redis://127.0.0.1:6379
export PRODUCTIONS_ENABLED=true
```

Start the Go server with its usual development configuration. Run the following in separate terminals with the same environment. The first worker serves plain assembly. The other three serve [directed cuts](../docs/architecture/ENGINES.md).

```sh
node services/toonflow/worker.ts assemble
node services/toonflow/worker.ts plan
node services/toonflow/worker.ts dialogue
node services/toonflow/worker.ts cut
```

## Approve inputs

As the local operator, set TENANT_ID to a real development tenant ObjectID. SOURCE_DIR must contain reviewed MP4 files numbered from 0. The last argument specifies the count (1–75). For directed mode, include shots.json and the matching numbered WAVs. The operator owns editorial approval and source rights.

```sh
REVISION=$(cd apps/saas/backend && go run ./cmd/approve "$TENANT_ID" "$SOURCE_DIR" assembly 2)
```

Use an absolute SOURCE_DIR. The importer copies files into approved/TENANT_ID/REVISION. SHA-256 of the manifest binds the ordered clip filenames, file hashes, mode and clip count. Imports do not modify existing revisions. The relay verifies each file digest when staging the job. Never allow customer writes to this volume.

## Submit, check and download

Set API to the server origin without a trailing slash and TOKEN to a LastSaaS user access token. Use a new Idempotency-Key for each distinct request. The key must contain 1–128 letters, digits, underscores or hyphens.

```sh
headers=(-H "Authorization: Bearer $TOKEN" -H "X-Tenant-ID: $TENANT_ID")
curl -fsS "${headers[@]}" -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: episode01-edit01' \
  -d "{\"revision\":\"$REVISION\"}" "$API/api/productions"
```

POST returns 202 with a Location header and a job record. Set JOB_ID to its id. The record includes revision, mode, clips, status, stage, completedStages, createdAt and updatedAt. Repeat submissions with the same tenant, key and revision return the same job, including terminal results.

```sh
curl -fsS "${headers[@]}" "$API/api/productions/$JOB_ID"
# After status reaches completed
curl -fsS "${headers[@]}" "$API/api/productions/$JOB_ID/output" -o movie.mp4
```

| Status | Meaning |
| --- | --- |
| queued | MongoDB committed the job and dispatch intent together |
| running | A stage is dispatched or awaiting the next checkpoint. This does not guarantee an active worker |
| completed | All stages returned done and a nonempty regular MP4 file is available |
| failed | Media validation or a worker failed. Submit a corrected revision with a fresh key |

Expect 400 for malformed input, 401 for missing authentication, 403 for revoked membership, 404 for inaccessible job or media, 409 for conflicting keys or premature downloads, and 503 for unavailable job storage. Downloads support byte ranges. Requests after membership revocation are checked again.

## Persistence and recovery

Startup with the feature enabled applies the productionJobs validator, unique (tenantId, key) index and sparse dispatchAt index. The database user needs collection creation, collMod, index management and read/write access. Disable the flag and restart to stop new work while preserving records. Existing private workers may finish dispatched work.

The transactional outbox is embedded in the job document. A majority-acknowledged insert creates the job and pending stage atomically. A one-minute lease fences competing updates. The relay uses the same [Redis submission protocol](README.md) as the CLI and polls each stage's result key. The results stream is informational. Each successful checkpoint updates the completed stages and schedules the next stage in the same write. A terminal update removes dispatchAt.

On restart the relay resumes due records. If Redis loses its data, the current free stage can run again. Keep immutable job workspaces across restarts. A completed job requires its stored output. Neither missing output recovery nor indefinite retention is guaranteed. Do not enable paid generation on this retry path.
