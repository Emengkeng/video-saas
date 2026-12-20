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
