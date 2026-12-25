-- 025: Seed menus and system_config for approval/registration features

-- 1. Insert approval menu
INSERT INTO menu (name, path, icon, sort_order, is_active, parent_id)
VALUES ('승인 대기', '/approvals', 'ClipboardCheck', 25, true, NULL)
ON CONFLICT DO NOTHING;

-- 2. Insert admin registration management menu
INSERT INTO menu (name, path, icon, sort_order, is_active, parent_id)
VALUES ('가입 신청 관리', '/admin-registrations', 'UserPlus', 26, true, NULL)
ON CONFLICT DO NOTHING;

-- 3. Assign both menus to SUPERADMIN role
INSERT INTO role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM role r, menu m
WHERE r.name = 'superadmin' AND m.path = '/approvals'
ON CONFLICT DO NOTHING;

INSERT INTO role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM role r, menu m
WHERE r.name = 'superadmin' AND m.path = '/admin-registrations'
ON CONFLICT DO NOTHING;

-- 4. Insert system_config entries
INSERT INTO system_config (config_key, config_value, value_type, category, label, description)
VALUES
  ('approval.required', '"true"'::jsonb, 'BOOLEAN', 'content', '컨텐츠 승인 필수', '컨텐츠 게시 시 승인 필요 여부'),
  ('approval.super_admin_bypass', '"true"'::jsonb, 'BOOLEAN', 'content', 'SUPERADMIN 직접 발행', 'SUPERADMIN 직접 발행 허용'),
  ('registration.enabled', '"true"'::jsonb, 'BOOLEAN', 'auth', '자가 가입 허용', '관리자 자가 가입 허용 여부'),
  ('registration.rate_limit_per_hour', '5'::jsonb, 'NUMBER', 'auth', '시간당 가입 제한', '시간당 가입 요청 제한 수')
ON CONFLICT (config_key) DO NOTHING;
