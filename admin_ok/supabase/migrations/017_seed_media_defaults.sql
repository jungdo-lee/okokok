-- Seed default media folders
INSERT INTO media_folder (name, path, sort_order) VALUES
  ('images', '/images', 1),
  ('documents', '/documents', 2),
  ('videos', '/videos', 3)
ON CONFLICT (path) DO NOTHING;

-- Get the root menu parent (NULL parent)
-- Seed "대시보드" menu if not exists, and "미디어 관리" menu
DO $$
DECLARE
  v_dashboard_menu_id UUID;
  v_media_menu_id UUID;
  v_role_superadmin UUID;
  v_role_admin UUID;
  v_role_manager UUID;
  v_role_viewer UUID;
BEGIN
  -- Get role IDs
  SELECT id INTO v_role_superadmin FROM role WHERE name = 'superadmin';
  SELECT id INTO v_role_admin FROM role WHERE name = 'admin';
  SELECT id INTO v_role_manager FROM role WHERE name = 'manager';
  SELECT id INTO v_role_viewer FROM role WHERE name = 'viewer';

  -- Insert Media menu
  INSERT INTO menu (name, path, icon, sort_order, is_active, parent_id)
  VALUES ('미디어 관리', '/media', 'Image', 50, true, NULL)
  ON CONFLICT DO NOTHING
  RETURNING id INTO v_media_menu_id;

  -- If already exists, find it
  IF v_media_menu_id IS NULL THEN
    SELECT id INTO v_media_menu_id FROM menu WHERE path = '/media' LIMIT 1;
  END IF;

  -- Grant media menu access to MANAGER+ roles
  IF v_media_menu_id IS NOT NULL THEN
    INSERT INTO role_menu (role_id, menu_id) VALUES
      (v_role_superadmin, v_media_menu_id),
      (v_role_admin, v_media_menu_id),
      (v_role_manager, v_media_menu_id)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
