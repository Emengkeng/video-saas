# Local operation only

Follow the [root setup](README.md). Use standalone Redis 7 on loopback with a dedicated data directory and no other tenants. The CLI reads REDIS_ADDR (host:port) and the worker reads REDIS_URL. Both default to loopback port 6379. MEDIA_ROOT defaults to runtime relative to the worker process. Use an absolute path on one filesystem supporting hard links. Only operators may write trusted clips there. Never expose Redis or the worker publicly.

A stopped worker can be restarted with the same Redis and media root. Pending entries become reclaimable after 60 seconds. A terminal failure needs a new job ID after correcting the inputs. Do not run FLUSHDB. The smoke script creates and removes its own temporary instance.

Production is pending. For the opt-in P02 server use the [API setup and migration](contracts/PRODUCTIONS.md). Before rollout restrict worker permissions, sandbox media decoding, configure authenticated encrypted Redis with persistence and no eviction, bound retention and CPU/disk usage, reconcile stale jobs and balances, test backups and replace local paths with authorized object storage. No cloud deployment or paid accounts are required for the local checks.

For directed jobs, run all [three stage workers](docs/architecture/ENGINES.md) against the same private Redis and local media root. Install Python 3.10+ on the plan host. Restart all workers together when upgrading from the original assembly contract.

P03 adds seriesRevisions and updates the productionJobs validator on opt-in startup. Run the [storyboard worker](contracts/STORYBOARDS.md) for planning. Keep OPENAI_PLANNING_TENANT, ALLOW_PAID_TAKE and provider keys unset for local development. Before downgrading, stop new submissions and drain storyboard jobs. Previous validators cannot process those records.

P04 adds [managed generation](contracts/GENERATION.md). Leave GENERATION_MODE off or use simulate with a replica set. The Go service creates three generation collections on opt-in startup. It owns the wallet and dispatcher. Remove legacy provider keys from the storyboard worker. Drain active jobs and reconcile holds before rollback. Preserve operation and budget records even if media is removed.
