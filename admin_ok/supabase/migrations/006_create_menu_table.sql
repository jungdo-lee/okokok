-- Menu table for dynamic navigation management
CREATE TABLE IF NOT EXISTS public.menu (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  path VARCHAR(255),
  icon VARCHAR(50),
  parent_id UUID REFERENCES public.menu(id) ON DELETE SET NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.admin(id),
  updated_by UUID REFERENCES public.admin(id)
);

-- Indexes
CREATE INDEX idx_menu_parent_id ON public.menu(parent_id);
CREATE INDEX idx_menu_sort_order ON public.menu(sort_order);
CREATE INDEX idx_menu_is_active ON public.menu(is_active);

-- Reuse existing update_updated_at_column function
CREATE TRIGGER set_menu_updated_at
  BEFORE UPDATE ON public.menu
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
