-- Content Schedule table for scheduled publishing
CREATE TABLE IF NOT EXISTS public.content_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES public.content(id) ON DELETE CASCADE,
  schedule_type VARCHAR(20) NOT NULL DEFAULT 'PUBLISH'
    CHECK (schedule_type IN ('PUBLISH', 'UNPUBLISH', 'BOTH')),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'EXECUTED', 'CANCELLED', 'FAILED')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  end_scheduled_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  failure_reason TEXT,
  retry_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES public.admin(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_schedule_pending ON public.content_schedule(status, scheduled_at) WHERE status = 'PENDING';
CREATE INDEX idx_schedule_content ON public.content_schedule(content_id);

-- Add is_scheduled flag to content table
ALTER TABLE public.content ADD COLUMN IF NOT EXISTS is_scheduled BOOLEAN DEFAULT FALSE;

-- Trigger for updated_at
CREATE TRIGGER set_content_schedule_updated_at
  BEFORE UPDATE ON public.content_schedule
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
