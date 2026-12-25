-- 023: Content approval workflow
-- Add review_requested and approved statuses, create approval log table

-- 1. Drop existing CHECK constraint on content.status
ALTER TABLE content DROP CONSTRAINT IF EXISTS content_status_check;

-- 2. Add new CHECK with 5 statuses
ALTER TABLE content ADD CONSTRAINT content_status_check
  CHECK (status IN ('draft', 'review_requested', 'approved', 'published', 'archived'));

-- 3. Create content_approval table for audit trail
CREATE TABLE IF NOT EXISTS content_approval (
  id BIGSERIAL PRIMARY KEY,
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL,
  from_status VARCHAR(30) NOT NULL,
  to_status VARCHAR(30) NOT NULL,
  requested_by UUID NOT NULL REFERENCES admin(id),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Index for efficient lookup
CREATE INDEX idx_content_approval_content_created
  ON content_approval(content_id, created_at DESC);
