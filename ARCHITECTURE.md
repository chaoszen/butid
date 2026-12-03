# Butid architecture v0.1

Cloudflare-native modular monolith initially; split deployments when operationally justified. Existing website deployment remains unchanged until staging is verified.

## Runtime
- Workers Static Assets: website, console, admin UI.
- Gateway Worker: api.butid.com, OpenAI-compatible /v1/models and /v1/chat/completions initially; streaming SSE.
- Control Worker: account, key, group, catalog and admin APIs; admin protected by Cloudflare Access plus application authorization.
- D1: relational catalog, users, key hashes, groups, model prices, providers, channels, routes, request history and ledger projections.
- SQLite Durable Object per account: authoritative balance, key budgets, reservations, settlement, idempotency and durable outbox. No network I/O inside monetary transactions.
- Queues: at-least-once delivery of outbox events to D1; deduplicate by event ID. DO alarms retry unpublished events.
- Workers Rate Limiting and WAF: abuse protection; exact account/key budgets enforced in DO.
- Workers Secrets: encryption master key; dynamic upstream credentials encrypted with AES-GCM and unique nonce, versioned key rotation. Never expose upstream credentials.
- Workers Observability / Analytics Engine: operational telemetry, not financial source of truth. R2 optional for sanitized archives.
- AI Gateway optional transport adapter: validate custom provider compatibility, SSE usage, privacy and retry semantics before enabling. Disable caching and automatic retries initially. Direct fetch adapter is baseline.
- Workflows optional for reconciliation and multi-step payment operations. External payment processor required for actual card payments.

## Domain model
Account 1:N API keys; each key selects exactly one Group. Group N:M Models via group_models, each with independently versioned retail pricing. Provider 1:N Channels; routes connect group/model to channels with upstream model alias, priority and procurement pricing. A channel can represent one upstream New API group/key. No silent fallback outside selected group. Only authorized resale resources.

## Request lifecycle
Authenticate hashed key, check active account/key/group and model authorization, select eligible channel, snapshot retail and procurement prices, reserve bounded maximum charge atomically in account DO, forward with upstream credential. Stream without buffering full response; collect usage including cache tokens. Settle actual usage idempotently, release unused reservation. Ambiguous upstream outcomes remain pending reconciliation, never blindly refund or retry. No retry after response bytes or ambiguous upstream acceptance. Persist request and ledger event via durable outbox. No prompt/response logging by default.

Money: integer micro-USD, explicit rounding, immutable price snapshots, separate retail and procurement records. Validate safe integer bounds or use bigint in calculations. No float balances. Account and key limits checked together. Admin adjustments and payments require idempotency and audit events.

## Delivery
Phase 1: catalog schema, adapter interface, local/staging Worker, mock upstream and concurrency tests.
Phase 2: auth, DO ledger, SSE accounting, queues and reconciliation.
Phase 3: console/admin, real upstream verification and payment integration.
Phase 4: production DNS and deployment after security, accounting and load tests.

Separate staging and production resources. Provision with Wrangler; no real resource IDs or credentials committed. Existing public site stays live. No claim of working billing or gateway until integration tests pass.
