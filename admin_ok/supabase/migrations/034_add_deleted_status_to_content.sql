-- ============================================================
-- Migration 034: Add 'deleted' to content status check constraint
-- ============================================================

ALTER TABLE content DROP CONSTRAINT IF EXISTS content_status_check;

ALTER TABLE content ADD CONSTRAINT content_status_check
  CHECK (status IN ('draft', 'review_requested', 'approved', 'published', 'archived', 'deleted'));
