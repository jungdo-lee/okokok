-- Login log table for tracking authentication attempts
CREATE TABLE IF NOT EXISTS public.admin_login_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES public.admin(id) ON DELETE SET NULL,
  login_id VARCHAR(50) NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  status VARCHAR(20) NOT NULL CHECK (status IN ('success', 'failed', 'locked')),
  failure_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_login_log_admin_id ON public.admin_login_log(admin_id);
CREATE INDEX idx_login_log_created_at ON public.admin_login_log(created_at DESC);
CREATE INDEX idx_login_log_status ON public.admin_login_log(status);
