-- Content Locale table for multilingual content
CREATE TABLE IF NOT EXISTS public.content_locale (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES public.content(id) ON DELETE CASCADE,
  locale VARCHAR(10) NOT NULL DEFAULT 'ko',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  translation_status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
    CHECK (translation_status IN ('DRAFT', 'COMPLETE', 'NEEDS_UPDATE')),
  translated_by UUID REFERENCES public.admin(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE UNIQUE INDEX idx_locale_unique ON public.content_locale(content_id, locale);
CREATE INDEX idx_locale_status ON public.content_locale(translation_status);

-- Add preferred_locale to admin table
ALTER TABLE public.admin ADD COLUMN IF NOT EXISTS preferred_locale VARCHAR(10) DEFAULT 'ko';

-- Trigger for updated_at
CREATE TRIGGER set_content_locale_updated_at
  BEFORE UPDATE ON public.content_locale
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
