-- Alter admin_activity_log for enhanced audit logging

-- target_id: UUID → VARCHAR(100) to support non-UUID identifiers
ALTER TABLE admin_activity_log ALTER COLUMN target_id TYPE VARCHAR(100) USING target_id::VARCHAR(100);

-- New columns for denormalized admin name, target label, and user agent
ALTER TABLE admin_activity_log ADD COLUMN admin_name VARCHAR(100) NOT NULL DEFAULT '';
ALTER TABLE admin_activity_log ADD COLUMN target_label VARCHAR(255);
ALTER TABLE admin_activity_log ADD COLUMN user_agent TEXT;

-- Backfill admin_name from admin table
UPDATE admin_activity_log aal SET admin_name = COALESCE(a.name, '(삭제된 관리자)')
FROM admin a WHERE aal.admin_id = a.id AND aal.admin_name = '';
UPDATE admin_activity_log SET admin_name = '(알 수 없음)' WHERE admin_name = '';

-- Additional indexes for query performance
CREATE INDEX IF NOT EXISTS idx_activity_log_target_type ON admin_activity_log(target_type);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_action ON admin_activity_log(created_at DESC, action);
