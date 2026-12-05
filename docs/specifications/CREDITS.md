# Credit and billing invariants

Status: target specification; production lifecycle not implemented yet.

## Units and authority

Use integer credits and integer currency minor units. Every amount has a unit/currency. Providers may bill fractional currency; round at documented boundaries, not silently on every poll. A server-side versioned tariff computes quotes. Browser/worker submitted amounts never determine what to charge.

Keep subscription and purchased credit grants with source, expiration policy and original grant id. Available, reserved, consumed and expired balances are explicit. An immutable ledger records every grant, reserve, settle, release, expiry and adjustment. Balance projections are transactionally updated or reconcilable. Never delete financial history to repair balances.

## Operation lifecycle

1. Receive tenant-scoped idempotency key plus approved plan/quote version.
2. In one short transaction validate active entitlement, authorization and remaining project spend ceiling; allocate across eligible grants, reserve funds, create operation and outbox record.
3. Persist provider submission intent before the network call. No remote call happens in a DB transaction.
4. Record returned provider identifiers. Unknown submission outcome stays uncertain and is reconciled before any replacement submission.
5. Settle actual bounded cost idempotently; release unused funds. Cannot settle/release twice or more than reserved. If actual provider spend exceeds reservation, record liability/incident and pause further work; do not silently overdraw or demand extra customer payment outside approval.

Settling an accepted remote operation and accepting an output are distinct decisions: a provider may bill a completed clip that fails creative review. Retry/repair needs its own operation and budget authorization. Technical failure refunds follow the published policy and provider bill, not blanket assumptions.

## Cross-bucket and renewal policy

Allocate eligible subscription grants first, then purchased grants; one operation can combine both. Persist exact allocation. Reservations created while a grant is valid remain earmarked until settled/released under the configured hold timeout. On release, amounts return only to the original still-valid grant; otherwise record expiration. Never mint fresh subscription credits by releasing an old reservation after renewal. Use UTC instants and a configured billing period boundary; do not infer resets from browser time.

## Stripe recovery

Unique provider event id prevents concurrent event ownership. A separate unique business grant key (checkout session/payment/invoice + grant purpose) prevents duplicate effects across different webhook events. Processing has lease/expiry and durable progress. Mark completed only after business effects commit. Reconcile processing claims after crashes. Confirm payment state and handle asynchronous payment success/failure; receiving checkout completion alone is not universally proof of payment.

Out-of-order invoices/subscription updates cannot roll back newer state. Refunds/disputes create auditable adjustments: if purchased credits are already consumed, record debt/restrict future spending according to policy rather than corrupt balances. Reconcile webhook payload versus current Stripe object when required. No live Stripe operations in unit tests.

## Resume

Credit grant commits a durable resume/outbox intent. Resume only credit-paused, approved, non-cancelled operations with valid entitlement and matching plan version. Recheck balance atomically; top-up is not automatic permission for an increased budget or expired quote. Duplicate grant/resume events are harmless.

Before beta define and show policies for quote expiry, hold expiry, unused subscription rollover, purchased-credit expiry, customer dissatisfaction, provider technical failures, refunds and partially spent cancelled jobs. Do not ship unresolved policy as hidden code behavior.
