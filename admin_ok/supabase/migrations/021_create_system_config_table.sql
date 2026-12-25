-- System Config table for dynamic settings
CREATE TABLE IF NOT EXISTS public.system_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_key VARCHAR(100) NOT NULL,
  config_value JSONB NOT NULL DEFAULT 'null'::jsonb,
  value_type VARCHAR(20) NOT NULL DEFAULT 'STRING'
    CHECK (value_type IN ('STRING', 'NUMBER', 'BOOLEAN', 'JSON', 'ARRAY')),
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  label VARCHAR(200) NOT NULL,
  description TEXT,
  is_sensitive BOOLEAN DEFAULT FALSE,
  default_value JSONB,
  validation JSONB,
  sort_order INTEGER DEFAULT 0,
  updated_by UUID REFERENCES public.admin(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE UNIQUE INDEX idx_config_key ON public.system_config(config_key);
CREATE INDEX idx_config_category ON public.system_config(category);

-- Trigger for updated_at
CREATE TRIGGER set_system_config_updated_at
  BEFORE UPDATE ON public.system_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
