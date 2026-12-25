-- Add content management menus
INSERT INTO public.menu (id, name, path, icon, parent_id, sort_order, is_active) VALUES
  ('00000000-0000-0000-0000-000000000010', '컨텐츠 관리', '/contents', 'FileText', NULL, 5, true),
  ('00000000-0000-0000-0000-000000000011', '컨텐츠 유형', '/contents/types', 'Settings', NULL, 6, true);

-- All roles can view contents
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000010'::uuid
FROM public.role r;

-- admin+ roles can manage content types
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000011'::uuid
FROM public.role r
WHERE r.level >= 50;
