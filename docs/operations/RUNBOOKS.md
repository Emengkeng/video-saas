# Operations and recovery runbooks

Status: operational design; commands/targets must be completed in T14 before production.

## Provider timeout after submission
Mark submission_unknown; stop automatic replacement calls; preserve reserved funds and request correlation. Query known provider identifiers/idempotency receipt. On confirmed completion copy/validate output and settle once. On confirmed non-creation release or retry within budget. If unresolvable, reconciliation_required and operator review; do not promise exactly-once provider charging.

## Credits exhausted / top-up
Stop new paid operations. Let already-funded remote work reconcile. Preserve validated assets and manifests. After an idempotent grant, durable resume checks approval/version/quote/entitlement/ceiling. Never resume a manually paused/cancelled/deleted project.

## Worker or queue failure
Expire lease, fence stale result, reconcile submitted remote tasks, then dispatch unresolved technical work. Redis loss is recovered from Mongo outbox/operation state; do not infer job loss means provider task loss. Backlog fairness prevents one series consuming all slots.

## Partial payment event
Inspect business grant key, event lease and applied ledger effects. Resume from committed progress. Never delete marker rows and replay blindly. Compare Stripe authoritative object and internal grant/transaction records in test mode before production repair.

## Restore / deployment rollback
Restore Mongo backup to isolated environment, verify ledger totals, use versioned asset manifests and run provider reconciliation with outbound paid submission disabled. Roll back new-job routing first; do not open new-schema checkpoints with old code. Keep old worker image available for in-flight operations. Verify deletion/retention policies after restore.

## Provider outage / cost spike
Open circuit for quota/auth failures; preserve jobs, surface estimated delay. Route only compatible unsubmitted work within approved price/privacy. Disable new expensive submissions when spend approaches configured cap. Provider prepaid balance differs from customer credits; alert on both.

## Required dashboards
Queue age by tenant/mode; reservations and unsettled liability; duplicate grants/settlements; provider 429/timeouts/unknown submissions; spend vs approved ceilings; media failures; identity/voice defects; storage growth; dead letters; failed top-up resumes; rollback/restore audit.
