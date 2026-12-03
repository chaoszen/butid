# Staging deployment

Use a separate Cloudflare D1 database and Worker, not the website configuration.
From backend, after CI passes:

1. npx wrangler login
2. npx wrangler d1 create butid-staging
3. Add DB binding with the returned real database ID and migrations_dir migrations to wrangler.jsonc. Add LEDGER binding for AccountLedger and migration tag v1 with new_sqlite_classes.
4. npx wrangler d1 migrations apply DB --remote
5. npx wrangler deploy --dry-run

Keep workers_dev and preview_urls disabled until an authenticated test entry point is prepared. Do not attach api.butid.com yet. No real upstream secrets are required for this stage.

The scheduled handler is available but no cron trigger is enabled yet. Start with a five-minute Cron Trigger after validating runtime limits and recovery pagination. The sweep does not resolve unknown upstream usage. Queue/alarm delivery, starvation protection for unrecoverable requests, and operational alerting remain outstanding. No real resources are provisioned by this document.
