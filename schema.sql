-- One row: a hash of the sync code, and the merged practice progress.
CREATE TABLE IF NOT EXISTS store (id INTEGER PRIMARY KEY CHECK (id=1), code TEXT NOT NULL, doc TEXT NOT NULL, v INTEGER NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP);
