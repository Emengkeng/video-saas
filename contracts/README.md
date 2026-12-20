# Local assembly contract v1

This replaces the unused research drafts. It supports trusted local jobs only. Never replay the archived production-request v1/v2 messages here. Use a dedicated standalone Redis 7 instance.

| Stream | Fields, all strings |
| --- | --- |
| video:v1:assemble | tenant, job, clips |
| video:v1:results | tenant, job, status (done or failed) |
| video:v1:rejected | id of malformed or unregistered entry |

Tenant and job match `^[A-Za-z0-9_-]{1,64}$`. Clips is a canonical decimal integer from 1 through 75. Input files under MEDIA_ROOT/tenant/job are 0.mp4 through (clips−1).mp4. Output is movie.mp4. Use a fresh job ID for every changed input or failed render. The count check cannot detect changes to the bytes. Never allow uploads to modify an active work directory.

The Go submitter atomically creates the request key and queues the entry through Lua. Keys use video:v1:{tenant}:{job}:request and :result with placeholders replaced, excluding braces. A repeat with the same count reads the terminal result or waits for the existing task. Different counts conflict. A 35-minute wait timeout leaves the job intact.

Group toonflow-v1 reads one job per worker. Workers renew ownership every 20 seconds and reclaim after 60 seconds idle. Publication uses an atomic hard link within a job directory. A conflicting file must match the new render digest. The completion script checks current ownership, records one terminal status, publishes an event and acknowledges delivery. An interrupted worker can repeat computation. Treat events as at-least-once. Render errors end in failed. Rejected entries are acknowledged separately.

There is no stream trimming, result expiry, cancellation, database reconciliation or automatic retry for terminal errors yet. Losing local Redis state loses the request registry. Keep these keys isolated from customer workloads.

## Directed extension

The optional --directed command runs three sequential stages. Use video:v1:plan (group vimax-v1), video:v1:dialogue (aidrama-v1) and video:v1:cut (toonflow-cut-v1). They use the same tenant, job and clips fields as assemble. Each uses video:v1:{tenant}:{job}:{stage}:request and :result. Completion and rejection streams add a stage field. Consumers should treat older events without stage as assemble. A mode key per job prevents switching modes. Plain assembly retains its original keys. Upgrade all local processes together.

Go waits for done before sending the next stage. A terminal failure blocks subsequent stages. Re-running the command reuses terminal results. If the submitter stops, the operator must restart it to advance the job. This is a local workflow without a persistent Go scheduler.

shots.json contains 1–75 objects in edit order with each zero-based clip number exactly once, an integer camera from 0 to 74 and a boolean dialogue. Files refer to source clip numbers. A true flag requires a matching numbered WAV file (16-bit PCM, one or two channels, 8–48 kHz, maximum 24 MiB). Dialogue shots are limited to 120 seconds. Lines exceeding shot length beyond millisecond rounding fail. See the [example](../docs/architecture/ENGINES.md).

## P02 server path

The [production API](PRODUCTIONS.md) shares the Go queue publisher with the CLI. New dispatches also retain the stream entry ID under the stage key with suffix :entry. A repeated submission checks whether that entry or its terminal result remains before publishing again. A worker recreates its group after NOGROUP. The server persists its checkpoints independently in MongoDB. CLI-only jobs retain the original manual restart behavior.
