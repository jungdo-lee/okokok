-- ============================================================
-- Migration 033: Move API menus from Settings into grouped top-level "API" menu
-- ============================================================

DO $$
DECLARE
  max_sort INT;
  api_group_id UUID;
  superadmin_role_id UUID;
BEGIN
  -- Get current max sort order for top-level menus
  SELECT COALESCE(MAX(sort_order), 0) INTO max_sort FROM menu WHERE parent_id IS NULL;

  -- Create parent "API" group menu (no path, acts as collapsible group)
  INSERT INTO menu (name, path, icon, parent_id, sort_order, is_active)
  VALUES ('API', NULL, 'Globe', NULL, max_sort + 1, true)
  RETURNING id INTO api_group_id;

  -- Update paths and reparent under API group
  UPDATE menu
  SET path = '/api-keys', parent_id = api_group_id, sort_order = 1
  WHERE path = '/settings/api-keys';

  UPDATE menu
  SET path = '/api-docs', parent_id = api_group_id, sort_order = 2
  WHERE path = '/settings/api-docs';

  UPDATE menu
  SET path = '/api-playground', parent_id = api_group_id, sort_order = 3
  WHERE path = '/settings/api-playground';

  -- Assign API group menu to superadmin role
  SELECT id INTO superadmin_role_id FROM role WHERE name = 'superadmin' LIMIT 1;
  IF superadmin_role_id IS NOT NULL THEN
    INSERT INTO role_menu (role_id, menu_id)
    VALUES (superadmin_role_id, api_group_id)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
