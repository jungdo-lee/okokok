-- Media Folder Table
CREATE TABLE IF NOT EXISTS media_folder (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES media_folder(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  path VARCHAR(1024) NOT NULL UNIQUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_by UUID REFERENCES admin(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_media_folder_parent ON media_folder(parent_id);
CREATE INDEX idx_media_folder_path ON media_folder(path);

-- Media File Table
CREATE TABLE IF NOT EXISTS media_file (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id UUID REFERENCES media_folder(id) ON DELETE SET NULL,
  original_name VARCHAR(512) NOT NULL,
  storage_path VARCHAR(1024) NOT NULL UNIQUE,
  public_url TEXT NOT NULL,
  thumbnail_url TEXT,
  mime_type VARCHAR(128) NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  width INT,
  height INT,
  alt_text VARCHAR(512),
  tags TEXT[] DEFAULT '{}',
  reference_count INT NOT NULL DEFAULT 0,
  uploaded_by UUID REFERENCES admin(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_media_file_folder ON media_file(folder_id);
CREATE INDEX idx_media_file_mime ON media_file(mime_type);
CREATE INDEX idx_media_file_tags ON media_file USING GIN(tags);
CREATE INDEX idx_media_file_refs ON media_file(reference_count);
CREATE INDEX idx_media_file_uploader ON media_file(uploaded_by);
CREATE INDEX idx_media_file_created ON media_file(created_at DESC);

-- Auto-update updated_at trigger for media_file
CREATE OR REPLACE FUNCTION update_media_file_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_media_file_updated_at
  BEFORE UPDATE ON media_file
  FOR EACH ROW
  EXECUTE FUNCTION update_media_file_updated_at();

-- Create media storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to media bucket
CREATE POLICY "Public read access on media" ON storage.objects
  FOR SELECT USING (bucket_id = 'media');

-- Allow authenticated service role to manage media bucket
CREATE POLICY "Service role full access on media" ON storage.objects
  FOR ALL USING (bucket_id = 'media');
