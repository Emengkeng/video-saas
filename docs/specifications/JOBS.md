# Production operation and job state

Status: target design. MongoDB state is authoritative; Asynq delivers operation references at least once. A queue task is not the business operation and retry does not authorize new provider spending.

Operation states: planned -> reserved -> queued -> running -> validating -> succeeded. Paid remote tasks insert submitted before validating. Additional states: paused_credit, paused_user, cancel_requested, cancelled, failed_retryable, failed_terminal, submission_unknown, reconciliation_required. Distinguish a scene, its operation, an execution attempt and provider task identifiers.

Allowed control rules:
- paused_credit resumes only after balance/entitlement/budget recheck; paused_user requires explicit user resume.
- cancel_requested stops new submissions; reconcile already-submitted tasks. cancelled is a stable terminal customer state, while sunk provider charges may still settle.
- submission_unknown cannot automatically return to queued. Lookup provider receipt/idempotency outcome or escalate reconciliation.
- failed_retryable retries only the unresolved technical step. A known submitted video is polled/downloaded again before resubmission.
- succeeded output is immutable. Creative repair creates a new revision/operation rather than replacing accepted files in place.

```mermaid
stateDiagram-v2
  planned --> reserved
  planned --> paused_credit
  paused_credit --> reserved: approved funds available
  reserved --> queued
  queued --> running
  running --> validating: local render
  running --> submitted
  running --> submission_unknown: response lost
  submission_unknown --> reconciliation_required
  reconciliation_required --> submitted: task recovered
  submitted --> validating
  validating --> succeeded
  validating --> failed_retryable
  failed_retryable --> running: bounded authorized recovery
```

Each attempt has a monotonically increasing lease_epoch. Heartbeat renewal and result acceptance use compare-and-set. An expired worker cannot publish over a newer attempt. Correlate job_id, operation_id, attempt_id, tenant_id, engine revision and provider receipt; scrub credentials.

The outbox, consumer and reconciler must tolerate: crash before enqueue; enqueue before outbox ack; duplicate delivery; worker restart; API timeout after submit; remote completion before DB write; download failure; upload success before manifest commit; settlement before customer response. Reconciliation is a first-class scheduled process, not a manual script alone.

Local and cloud asset states are distinct. Publish only after media probe, size/hash checks and manifest commit. Stable workspaces plus validated content hashes enable resumption on another host. A cached local file does not authorize skipping ledger reconciliation.
