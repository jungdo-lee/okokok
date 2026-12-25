-- ============================================================
-- Migration 031: API Key Management Tables
-- ============================================================

-- API Key table
CREATE TABLE IF NOT EXISTS api_key (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  key_prefix VARCHAR(12) NOT NULL,
  key_hash VARCHAR(64) NOT NULL UNIQUE,
  previous_key_hash VARCHAR(64),
  rotation_grace_until TIMESTAMPTZ,
  key_type VARCHAR(10) NOT NULL DEFAULT 'LIVE' CHECK (key_type IN ('LIVE', 'TEST')),
  scopes TEXT[] DEFAULT '{}',
  allowed_origins TEXT[] DEFAULT '{}',
  rate_limit_per_minute INT NOT NULL DEFAULT 60,
  rate_limit_per_day INT NOT NULL DEFAULT 10000,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  total_requests BIGINT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES admin(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for api_key
CREATE INDEX idx_api_key_hash ON api_key (key_hash);
CREATE INDEX idx_api_key_previous_hash ON api_key (previous_key_hash) WHERE previous_key_hash IS NOT NULL;
CREATE INDEX idx_api_key_active ON api_key (is_active) WHERE is_active = true;
CREATE INDEX idx_api_key_created_by ON api_key (created_by);

-- API Key usage log
CREATE TABLE IF NOT EXISTS api_key_usage_log (
  id BIGSERIAL PRIMARY KEY,
  api_key_id UUID NOT NULL REFERENCES api_key(id) ON DELETE CASCADE,
  endpoint VARCHAR(500) NOT NULL,
  method VARCHAR(10) NOT NULL DEFAULT 'GET',
  status_code INT NOT NULL,
  response_time_ms INT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for usage log
CREATE INDEX idx_usage_log_key_date ON api_key_usage_log (api_key_id, created_at DESC);
CREATE INDEX idx_usage_log_created_at ON api_key_usage_log (created_at);

-- API Key rate counter (sliding window)
CREATE TABLE IF NOT EXISTS api_key_rate_counter (
  id BIGSERIAL PRIMARY KEY,
  api_key_id UUID NOT NULL REFERENCES api_key(id) ON DELETE CASCADE,
  window_type VARCHAR(10) NOT NULL CHECK (window_type IN ('MINUTE', 'DAY')),
  window_key VARCHAR(20) NOT NULL,
  request_count INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (api_key_id, window_type, window_key)
);

-- Index for rate counter
CREATE INDEX idx_rate_counter_lookup ON api_key_rate_counter (api_key_id, window_type, window_key);
CREATE INDEX idx_rate_counter_cleanup ON api_key_rate_counter (created_at);

-- Updated_at trigger for api_key
CREATE OR REPLACE FUNCTION update_api_key_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_api_key_updated_at
  BEFORE UPDATE ON api_key
  FOR EACH ROW
  EXECUTE FUNCTION update_api_key_updated_at();
