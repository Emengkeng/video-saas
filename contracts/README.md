# Draft internal contracts v1

These schemas and examples specify planned worker messages, not implemented HTTP endpoints. T03/T06 validate and refine them together with persistence. Change incompatible contracts through a new version and migration; never silently reinterpret a saved job.

A request contains server-created references, not customer-provided credentials, credit amounts, arbitrary local paths or class imports. Load the approved plan, tariff, tenant assets and limits from trusted state. The operation/attempt/lease tuple scopes result acceptance. A worker's tenant id echo is not proof of authorization; verify against the current DB lease.

Output objects must be validated inside the tenant's assigned storage prefix, with exact hashes, dimensions and duration checked before publishing. Provider receipts live in protected operation records, not public UI error strings. References in examples are dummy values.
