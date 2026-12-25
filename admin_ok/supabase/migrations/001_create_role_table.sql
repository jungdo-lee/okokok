-- Role table for admin role management
CREATE TABLE IF NOT EXISTS public.role (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  level INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed default roles (higher level = more privileges)
INSERT INTO public.role (name, description, level) VALUES
  ('superadmin', '최고 관리자 - 모든 권한', 100),
  ('admin', '일반 관리자 - 관리자 관리 제외', 50),
  ('manager', '매니저 - 제한된 관리 권한', 30),
  ('viewer', '뷰어 - 읽기 전용', 10);
