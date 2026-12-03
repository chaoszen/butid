# Account ledger foundation

One SQLite-backed Durable Object per account, addressed by trusted account ID. Transactional storage owns balance, holds, lifetime key budgets, idempotency records and ledger outbox. No network calls inside transactions. All amounts are integer micro-USD; calculate token costs with bigint and round once upward per request. Normalize upstream token categories to disjoint buckets first.

Initialize key budget explicitly before reserving. Credit requires verified payment or authorized adjustment in a future control layer. Reserve before dispatch, settle actual usage at or below hold, release only on verified non-billable outcome. Ambiguous outcomes or actual charges exceeding the hold remain pending for reconciliation. No automatic expiration or refund. A repeated reservation returns existing state; gateway must not redispatch it without a separate atomic dispatch claim (not implemented). No public RPC routes.

Outbox entries are atomic with balance changes but delivery, alarms, D1 projection, account attribution and deduplication consumer remain pending. No refunds after settlement or negative adjustments yet. No storage retention policy yet. Budget changes must be synchronized with key management before enabling traffic. Runtime tests, concurrent tests, payment verification and reconciliation required before production.
