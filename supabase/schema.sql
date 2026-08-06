-- Paper-Trail Protocol — Supabase PostgreSQL Schema
-- Run in Supabase SQL Editor or via supabase db push

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS officials (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'SUPERINTENDENT', 'INVIGILATOR', 'NODAL_OFFICER')),
  public_key_jwk JSONB NOT NULL,
  center_id TEXT NOT NULL DEFAULT 'CENTER-001',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL DEFAULT 'NEET-2026',
  center_id TEXT NOT NULL DEFAULT 'CENTER-001',
  asset_id TEXT NOT NULL UNIQUE,
  current_custodian TEXT NOT NULL REFERENCES officials(id),
  policy JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_TRANSIT' CHECK (status IN ('IN_TRANSIT', 'SECURE', 'COMPROMISED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS custody_events (
  id TEXT PRIMARY KEY,
  asset_id TEXT NOT NULL REFERENCES assets(asset_id),
  from_official_id TEXT NOT NULL REFERENCES officials(id),
  to_official_id TEXT NOT NULL REFERENCES officials(id),
  timestamp TIMESTAMPTZ NOT NULL,
  hash TEXT NOT NULL,
  previous_hash TEXT NOT NULL DEFAULT '',
  signature JSONB NOT NULL,
  signer_public_key JSONB NOT NULL,
  policy JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS anomaly_alerts (
  id TEXT PRIMARY KEY,
  rule_id TEXT NOT NULL,
  rule_name TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'WARNING', 'INFO')),
  message TEXT NOT NULL,
  asset_id TEXT NOT NULL,
  center_id TEXT,
  recommended_action TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_custody_events_asset ON custody_events(asset_id);
CREATE INDEX IF NOT EXISTS idx_custody_events_timestamp ON custody_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_anomaly_alerts_asset ON anomaly_alerts(asset_id);
CREATE INDEX IF NOT EXISTS idx_anomaly_alerts_severity ON anomaly_alerts(severity);

ALTER TABLE officials ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE custody_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE anomaly_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read for authenticated" ON officials FOR SELECT USING (true);
CREATE POLICY "Allow read for authenticated" ON assets FOR SELECT USING (true);
CREATE POLICY "Allow read for authenticated" ON custody_events FOR SELECT USING (true);
CREATE POLICY "Allow read for authenticated" ON anomaly_alerts FOR SELECT USING (true);
