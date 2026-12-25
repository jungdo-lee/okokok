-- Seed default menus matching existing MENU_ITEMS + new management menus
INSERT INTO public.menu (id, name, path, icon, parent_id, sort_order, is_active) VALUES
  ('00000000-0000-0000-0000-000000000001', '대시보드', '/', 'LayoutDashboard', NULL, 0, true),
  ('00000000-0000-0000-0000-000000000002', '관리자 관리', '/admin', 'Users', NULL, 1, true),
  ('00000000-0000-0000-0000-000000000003', '로그인 이력', '/logs/login', 'History', NULL, 2, true),
  ('00000000-0000-0000-0000-000000000004', '메뉴 관리', '/menus', 'Menu', NULL, 3, true),
  ('00000000-0000-0000-0000-000000000005', '권한 관리', '/menus/permissions', 'Shield', NULL, 4, true);

-- Assign menus to roles
-- All roles get Dashboard
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000001'::uuid
FROM public.role r;

-- All roles get Login History (read-only viewing)
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000003'::uuid
FROM public.role r;

-- admin+ roles get Admin Management
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000002'::uuid
FROM public.role r
WHERE r.level >= 50;

-- admin+ roles get Menu Management
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000004'::uuid
FROM public.role r
WHERE r.level >= 50;

-- superadmin only gets Permission Management
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000005'::uuid
FROM public.role r
WHERE r.level >= 100;
