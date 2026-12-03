# Backend scaffold

Separate from the existing website Worker. This is intentionally fail-closed, not a working relay.

Local smoke test: from backend, run `npx wrangler dev`; GET /health reports ready:false, all other routes return 503. Do not deploy to a public route until authentication and billing are implemented.

Next: provision staging D1 and SQLite DO bindings, add migrations, implement account ledger and mock upstream tests, then configure Queues and real provider credentials. No Cloudflare resources have been provisioned by this commit. See ../ARCHITECTURE.md.
