-- =============================================
-- 038: Content Search Index
-- Full-text search with tsvector + trigram similarity
-- =============================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE content_search_index (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL REFERENCES content(id) ON DELETE CASCADE UNIQUE,
  content_type_id UUID NOT NULL REFERENCES content_type(id) ON DELETE CASCADE,
  content_type_code VARCHAR(50) NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  category VARCHAR(100),
  tags TEXT[] DEFAULT '{}',
  search_vector TSVECTOR,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_search_vector ON content_search_index USING GIN(search_vector);
CREATE INDEX idx_search_title_trgm ON content_search_index USING GIN(title gin_trgm_ops);
CREATE INDEX idx_search_tags ON content_search_index USING GIN(tags);
CREATE INDEX idx_search_published ON content_search_index(content_type_code, status)
  WHERE status = 'published';

-- search_vector 자동 갱신 트리거
CREATE OR REPLACE FUNCTION build_search_vector() RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', coalesce(NEW.title,'')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW.category,'')), 'B') ||
    setweight(to_tsvector('simple', coalesce(array_to_string(NEW.tags,' '),'')), 'B') ||
    setweight(to_tsvector('simple', coalesce(NEW.body,'')), 'C');
  NEW.updated_at := NOW();
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_search_vector_update
  BEFORE INSERT OR UPDATE OF title, body, category, tags
  ON content_search_index FOR EACH ROW EXECUTE FUNCTION build_search_vector();
