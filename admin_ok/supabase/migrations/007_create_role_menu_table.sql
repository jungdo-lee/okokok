-- Role-Menu mapping table for role-based menu access control
CREATE TABLE IF NOT EXISTS public.role_menu (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.role(id) ON DELETE CASCADE,
  menu_id UUID NOT NULL REFERENCES public.menu(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(role_id, menu_id)
);

-- Indexes
CREATE INDEX idx_role_menu_role_id ON public.role_menu(role_id);
CREATE INDEX idx_role_menu_menu_id ON public.role_menu(menu_id);
