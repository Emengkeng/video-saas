# Local operation only

Follow the [root setup](README.md). Use standalone Redis 7 on loopback with a dedicated data directory and no other tenants. The CLI reads REDIS_ADDR (host:port) and the worker reads REDIS_URL. Both default to loopback port 6379. MEDIA_ROOT defaults to runtime relative to the worker process. Use an absolute path on one filesystem supporting hard links. Only operators may write trusted clips there. Never expose Redis or the worker publicly.

A stopped worker can be restarted with the same Redis and media root. Pending entries become reclaimable after 60 seconds. A terminal failure needs a new job ID after correcting the inputs. Do not run FLUSHDB. The smoke script creates and removes its own temporary instance.

Production is pending. For the opt-in P02 server use the [API setup and migration](contracts/PRODUCTIONS.md). Before rollout restrict worker permissions, sandbox media decoding, configure authenticated encrypted Redis with persistence and no eviction, bound retention and CPU/disk usage, reconcile stale jobs and balances, test backups and replace local paths with authorized object storage. No cloud deployment or paid accounts are required for the local checks.

For directed jobs, run all [three stage workers](docs/architecture/ENGINES.md) against the same private Redis and local media root. Install Python 3.10+ on the plan host. Restart all workers together when upgrading from the original assembly contract.

P03 adds seriesRevisions and updates the productionJobs validator on opt-in startup. Run the [storyboard worker](contracts/STORYBOARDS.md) for planning. Keep OPENAI_PLANNING_TENANT, ALLOW_PAID_TAKE and provider keys unset for local development. Before downgrading, stop new submissions and drain storyboard jobs. Previous validators cannot process those records.

P04 adds [managed generation](contracts/GENERATION.md). Leave GENERATION_MODE off or use simulate with a replica set. The Go service creates three generation collections on opt-in startup. It owns the wallet and dispatcher. Remove legacy provider keys from the storyboard worker. Drain active jobs and reconcile holds before rollback. Preserve operation and budget records even if media is removed.

## P06 and P07 rollback

The new studioExports collection, tenant exportBytes counter and generation model entry are additive. Use an isolated replica set, FFmpeg and a private filesystem shared by the Go replicas. STUDIO_EXPORT_BYTES limits reserved export capacity per tenant. Budget original media and backups separately. Run the server with restricted filesystem access, disk limits and a sandboxed media toolchain before staging.

1. Set STUDIO_EXPORTS_PAUSED=true on every instance. Drain export work while existing downloads remain available. Disable new live routes, finish polling and reconcile outstanding holds. Record export counts, tenant capacity and credit balances.
2. Snapshot MongoDB and the media volume together. Stop dispatchers. Revert the UI and API as a pair to P05 with GENERATION_MODE=off. Keep the new records and files intact. Do not requeue paid requests through legacy paths.
3. Restore the matching code, credentials and environment to resume. Check outstanding operation IDs, permissions, quota counters and file availability before removing the pause. Cleanup runs only for the active environment. Check expired exports after a prolonged shutdown.
4. The disposable test covers feature shutdown and recovery. A real staging backup restore and deployment rollback rehearsal remain required before launch.
