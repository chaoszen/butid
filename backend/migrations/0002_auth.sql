CREATE TABLE sessions (digest TEXT PRIMARY KEY NOT NULL, account_id TEXT NOT NULL REFERENCES accounts(id), created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, revoked_at INTEGER, CHECK(expires_at > created_at));
CREATE INDEX sessions_account ON sessions(account_id);
ALTER TABLE api_keys ADD COLUMN budget_micro INTEGER CHECK(budget_micro BETWEEN 0 AND 9007199254740991);
