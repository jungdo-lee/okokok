-- Seed "활동 이력" menu
INSERT INTO public.menu (id, name, path, icon, parent_id, sort_order, is_active) VALUES
  ('00000000-0000-0000-0000-000000000012', '활동 이력', '/logs/activity', 'FileText', NULL, 5, true);

-- Assign to admin+ roles (level >= 50)
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, '00000000-0000-0000-0000-000000000012'::uuid
FROM public.role r
WHERE r.level >= 50;
