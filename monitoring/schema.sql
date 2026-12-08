CREATE TABLE IF NOT EXISTS nodes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  region TEXT NOT NULL,
  bandwidth_mbps INTEGER NOT NULL,
  advertised_route TEXT NOT NULL,
  purchase_url TEXT NOT NULL DEFAULT '',
  token_hash TEXT NOT NULL,
  monthly_budget_bytes INTEGER NOT NULL DEFAULT 200000000000,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS latest (
  node_id TEXT PRIMARY KEY REFERENCES nodes(id),
  updated_at INTEGER NOT NULL,
  metrics TEXT NOT NULL,
  budget TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
  node_id TEXT NOT NULL REFERENCES nodes(id),
  bucket INTEGER NOT NULL,
  metrics TEXT NOT NULL,
  PRIMARY KEY (node_id, bucket)
);
CREATE TABLE IF NOT EXISTS benchmarks (
  id TEXT PRIMARY KEY,
  node_id TEXT NOT NULL REFERENCES nodes(id),
  measured_at INTEGER NOT NULL,
  operator TEXT NOT NULL,
  period TEXT NOT NULL,
  result TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS benchmarks_node_time ON benchmarks(node_id, measured_at);
CREATE INDEX IF NOT EXISTS history_time ON history(bucket);
