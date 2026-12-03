ALTER TABLE requests ADD COLUMN maximum_micro INTEGER CHECK(maximum_micro BETWEEN 0 AND 9007199254740991);
ALTER TABLE requests ADD COLUMN execution_snapshot TEXT;
CREATE INDEX requests_reconcile ON requests(status,created_at);
