-- Seed super admin account
-- Replace REPLACE_WITH_BCRYPT_HASH with a bcrypt hash of your own password before running.
INSERT INTO public.admin (login_id, password_hash, name, email, role_id, status)
SELECT
  'admin',
  'REPLACE_WITH_BCRYPT_HASH',
  '최고관리자',
  'admin@example.com',
  r.id,
  'active'
FROM public.role r
WHERE r.name = 'superadmin'
ON CONFLICT (login_id) DO NOTHING;
