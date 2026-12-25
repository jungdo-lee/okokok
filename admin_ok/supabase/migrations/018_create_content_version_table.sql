-- Content Version table for auto-snapshots
CREATE TABLE IF NOT EXISTS public.content_version (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES public.content(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(20) NOT NULL,
  changed_fields TEXT[] DEFAULT '{}',
  change_summary TEXT,
  created_by UUID REFERENCES public.admin(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_version_content ON public.content_version(content_id, created_at DESC);
CREATE UNIQUE INDEX idx_version_unique ON public.content_version(content_id, version_number);
