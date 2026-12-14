# Deployment status

No deployment configuration for the combined product exists yet, and no deployment is authorized by repository setup.

The adopted `apps/saas/Dockerfile` describes the original application only. Its build context is apps/saas, and it expects a local backend/config/prod.yaml that is not tracked. It does not start the Node animation worker, MongoDB, Redis or private object storage. The inherited Fly files are examples, not a configured destination. Never deploy them blindly.

The old LastSaaS CLAUDE.md referred to Dockerfile.saas and a two-backend Caddy/supervisord architecture; those files are not present in this adopted snapshot. This project instead plans product handlers inside the existing LastSaaS Go server and a private Node/FFmpeg render worker. Do not invent a second account/billing backend to satisfy obsolete instructions.

T00 establishes local setup and test mode. T14 creates an explicit combined deployment package after the integration and recovery gates pass. Separate app, queue consumer and isolated render workers; use a MongoDB replica set, Redis persistence for Asynq, private S3-compatible storage, secret injection, backups and per-provider budget/quota caps. Production topology and actual prices must be verified at that task.

Before any deployment, document exact services, build contexts, health checks, migration/rollback plan, backup restore proof, private network boundaries and environment variables. Obtain the user's deployment instruction for the concrete target; do not auto-publish this scaffold.
