-- Activity log table for admin action auditing
CREATE TABLE IF NOT EXISTS public.admin_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.admin(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL,
  target_type VARCHAR(50),
  target_id UUID,
  details JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_activity_log_admin_id ON public.admin_activity_log(admin_id);
CREATE INDEX idx_activity_log_action ON public.admin_activity_log(action);
CREATE INDEX idx_activity_log_created_at ON public.admin_activity_log(created_at DESC);
