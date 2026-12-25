-- 024: Admin self-registration with approval workflow
-- Add pending_approval/rejected statuses, registration log table

-- 1. Drop existing CHECK constraint on admin.status
ALTER TABLE admin DROP CONSTRAINT IF EXISTS admin_status_check;

-- 2. Add new CHECK with 5 statuses
ALTER TABLE admin ADD CONSTRAINT admin_status_check
  CHECK (status IN ('pending_approval', 'active', 'inactive', 'locked', 'rejected'));

-- 3. Add registration-related columns
ALTER TABLE admin
  ADD COLUMN IF NOT EXISTS requested_role_id UUID REFERENCES role(id),
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES admin(id),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- 4. Make role_id nullable for pending registrations
ALTER TABLE admin ALTER COLUMN role_id DROP NOT NULL;

-- 5. Create admin_registration_log table
CREATE TABLE IF NOT EXISTS admin_registration_log (
  id BIGSERIAL PRIMARY KEY,
  admin_id UUID NOT NULL REFERENCES admin(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL,
  from_status VARCHAR(30),
  to_status VARCHAR(30) NOT NULL,
  processed_by UUID REFERENCES admin(id),
  reason TEXT,
  ip_address VARCHAR(45),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Index for efficient lookup
CREATE INDEX idx_admin_registration_log_admin_created
  ON admin_registration_log(admin_id, created_at DESC);
