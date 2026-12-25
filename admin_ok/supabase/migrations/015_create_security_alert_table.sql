-- Security Alert Table
CREATE TABLE IF NOT EXISTS security_alert (
  id BIGSERIAL PRIMARY KEY,
  alert_code VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL DEFAULT 'medium',
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  related_admin_id UUID REFERENCES admin(id) ON DELETE SET NULL,
  detail JSONB DEFAULT '{}',
  is_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_by UUID REFERENCES admin(id) ON DELETE SET NULL,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_security_alert_severity ON security_alert(severity);
CREATE INDEX idx_security_alert_acknowledged ON security_alert(is_acknowledged);
CREATE INDEX idx_security_alert_created ON security_alert(created_at DESC);
CREATE INDEX idx_security_alert_admin ON security_alert(related_admin_id);
