-- Content Type table for flexible CMS schema definition
CREATE TABLE IF NOT EXISTS public.content_type (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  field_schema JSONB NOT NULL DEFAULT '[]'::jsonb,
  search_config JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.admin(id),
  updated_by UUID REFERENCES public.admin(id)
);

-- Indexes
CREATE INDEX idx_content_type_code ON public.content_type(code);
CREATE INDEX idx_content_type_is_active ON public.content_type(is_active);

-- Reuse existing update_updated_at_column function
CREATE TRIGGER set_content_type_updated_at
  BEFORE UPDATE ON public.content_type
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
