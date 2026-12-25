-- Admin table for custom authentication
CREATE TABLE IF NOT EXISTS public.admin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  login_id VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  role_id UUID NOT NULL REFERENCES public.role(id),
  status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive', 'locked')),
  failed_login_count INT NOT NULL DEFAULT 0,
  last_login_at TIMESTAMPTZ,
  locked_at TIMESTAMPTZ,
  memo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.admin(id),
  updated_by UUID REFERENCES public.admin(id)
);

-- Index for login queries
CREATE INDEX idx_admin_login_id ON public.admin(login_id);
CREATE INDEX idx_admin_status ON public.admin(status);
CREATE INDEX idx_admin_role_id ON public.admin(role_id);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_admin_updated_at
  BEFORE UPDATE ON public.admin
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
