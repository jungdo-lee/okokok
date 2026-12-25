-- 027: Create scheduler tables for job scheduling system

-- Table: scheduler_job
CREATE TABLE scheduler_job (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  job_type VARCHAR(50) NOT NULL,
  cron_expression VARCHAR(100) NOT NULL,
  description TEXT,
  config JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  timeout_seconds INTEGER DEFAULT 300,
  max_retries INTEGER DEFAULT 3,
  retry_delay_seconds INTEGER DEFAULT 60,
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ,
  created_by UUID REFERENCES admin(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table: scheduler_execution
CREATE TABLE scheduler_execution (
  id BIGSERIAL PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES scheduler_job(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'RUNNING',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  duration_ms INTEGER,
  result JSONB,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  triggered_by VARCHAR(20) DEFAULT 'SCHEDULER'
);

CREATE INDEX idx_scheduler_execution_job_started ON scheduler_execution (job_id, started_at DESC);
CREATE INDEX idx_scheduler_execution_status_started ON scheduler_execution (status, started_at);

-- Table: scheduler_heartbeat
CREATE TABLE scheduler_heartbeat (
  id VARCHAR(50) PRIMARY KEY,
  last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);
