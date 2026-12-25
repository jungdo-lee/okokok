-- =============================================
-- 037: User Content State Table
-- View tracking, read status, bookmarks per subscriber+content
-- =============================================

CREATE TABLE public_user_content_state (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscriber_id UUID NOT NULL REFERENCES public_subscriber(id) ON DELETE CASCADE,
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE,
  content_type_code VARCHAR(50) NOT NULL,
  -- View
  view_count INT NOT NULL DEFAULT 0,
  viewed_at TIMESTAMPTZ,
  last_viewed_at TIMESTAMPTZ,
  -- Read
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  -- Bookmark
  is_bookmarked BOOLEAN NOT NULL DEFAULT false,
  bookmarked_at TIMESTAMPTZ,
  -- Meta
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(subscriber_id, content_id)
);
CREATE INDEX idx_ucs_bookmarks ON public_user_content_state(subscriber_id, bookmarked_at DESC)
  WHERE is_bookmarked = true;
CREATE INDEX idx_ucs_recents ON public_user_content_state(subscriber_id, last_viewed_at DESC)
  WHERE last_viewed_at IS NOT NULL;
