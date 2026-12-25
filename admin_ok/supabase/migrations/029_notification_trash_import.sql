-- 029: Notification Hub, Trash & Soft Delete, Import/Export support
-- This migration adds:
-- 1. notification table for in-app notifications
-- 2. notification_channel_log for tracking email/SMS delivery
-- 3. Soft delete support for content and media_file tables

-- ============================================================================
-- Notification Tables
-- ============================================================================

-- Create notification table for in-app notifications
CREATE TABLE notification (
    id            BIGSERIAL PRIMARY KEY,
    recipient_id  UUID NOT NULL REFERENCES admin(id) ON DELETE CASCADE,
    event_type    VARCHAR(50) NOT NULL,
    title         VARCHAR(200) NOT NULL,
    body          TEXT,
    link          VARCHAR(500),
    metadata      JSONB DEFAULT '{}',
    is_read       BOOLEAN DEFAULT false,
    read_at       TIMESTAMPTZ,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Index for unread notifications (most common query)
CREATE INDEX idx_notification_unread ON notification(recipient_id, created_at DESC)
    WHERE is_read = false;

-- Index for all notifications
CREATE INDEX idx_notification_all ON notification(recipient_id, created_at DESC);

-- Create notification_channel_log for external notification tracking
CREATE TABLE notification_channel_log (
    id            BIGSERIAL PRIMARY KEY,
    event_type    VARCHAR(50) NOT NULL,
    channel       VARCHAR(20) NOT NULL,
    payload       JSONB NOT NULL,
    status        VARCHAR(20) NOT NULL,
    error_message TEXT,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Soft Delete Support for Content
-- ============================================================================

-- Add soft delete columns to content table
ALTER TABLE content ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE content ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES admin(id);
ALTER TABLE content ADD COLUMN IF NOT EXISTS previous_status VARCHAR(30);

-- Index for deleted content (trash functionality)
CREATE INDEX idx_content_deleted ON content(deleted_at)
    WHERE status = 'deleted';

-- ============================================================================
-- Soft Delete Support for Media Files
-- ============================================================================

-- Add soft delete columns to media_file table
ALTER TABLE media_file ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false;
ALTER TABLE media_file ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE media_file ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES admin(id);

-- Index for deleted media files
CREATE INDEX idx_media_deleted ON media_file(deleted_at)
    WHERE is_deleted = true;
