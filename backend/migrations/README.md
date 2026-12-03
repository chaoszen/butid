# D1 schema

Apply locally after provisioning a D1 binding named DB in backend/wrangler.jsonc (database_name and database_id from Wrangler). Run from backend: npx wrangler d1 migrations apply DB --local. Remote staging only after local tests. No production IDs are committed.

Timestamps are Unix milliseconds. Prices are integer micro-USD per million tokens. NULL cache price means unsupported/unconfigured, not free. All catalog resources start disabled. API key digest only; credential_ref points to a future encrypted credential store or Worker secret. No real credentials or prices are seeded.

Group selection is mandatory per key. Routes must reference an existing group/model pair. Retail and procurement prices are append-only; choose latest effective_at <= request start. Application must validate cross-record request ownership and price/route consistency. Request and ledger tables are asynchronous projections, not authoritative balances. Account DO will own reservations, key budgets, payment idempotency and ledger sequence. Payment and authentication schemas follow their implementation phases. No request body storage.

HTTPS check is not SSRF protection; runtime must validate upstream destinations and redirect policy. D1 migration has not yet been run against a Cloudflare database.
