-- ============================================================
-- Migration 032: Seed API Key configuration, menus, scheduler jobs
-- ============================================================

-- System config entries for API Key management
INSERT INTO system_config (config_key, config_value, value_type, category, label, description, is_sensitive, default_value, sort_order)
VALUES
  ('api.require_api_key', 'false', 'BOOLEAN', 'api', 'API Key 필수 여부', 'Public API 호출 시 API Key를 필수로 요구할지 여부입니다. false이면 키 없이도 접근 가능합니다.', false, 'false', 10),
  ('api.default_rate_limit_per_minute', '60', 'NUMBER', 'api', '분당 기본 요청 제한', 'API Key 생성 시 기본 분당 요청 제한입니다.', false, '60', 11),
  ('api.default_rate_limit_per_day', '10000', 'NUMBER', 'api', '일일 기본 요청 제한', 'API Key 생성 시 기본 일일 요청 제한입니다.', false, '10000', 12),
  ('api.usage_log_retention_days', '90', 'NUMBER', 'api', '사용 로그 보관 기간(일)', 'API 사용 로그를 보관하는 기간입니다.', false, '90', 13),
  ('api.public_default_per_page', '20', 'NUMBER', 'api', 'Public API 기본 페이지 크기', 'Public API 목록 조회 시 기본 페이지 크기입니다.', false, '20', 14),
  ('api.public_max_per_page', '100', 'NUMBER', 'api', 'Public API 최대 페이지 크기', 'Public API 목록 조회 시 최대 페이지 크기입니다.', false, '100', 15),
  ('api.public_cache_list_seconds', '60', 'NUMBER', 'api', '목록 캐시 TTL(초)', 'Public API 목록 응답의 Cache-Control max-age 값입니다.', false, '60', 16),
  ('api.public_cache_detail_seconds', '300', 'NUMBER', 'api', '상세 캐시 TTL(초)', 'Public API 상세 응답의 Cache-Control max-age 값입니다.', false, '300', 17)
ON CONFLICT (config_key) DO NOTHING;

-- Menu entries for API Key management (under Settings group)
-- First, find the settings parent menu id
DO $$
DECLARE
  settings_menu_id UUID;
  superadmin_role_id UUID;
  max_sort INT;
BEGIN
  -- Get settings menu
  SELECT id INTO settings_menu_id FROM menu WHERE path = '/settings' LIMIT 1;

  -- Get superadmin role
  SELECT id INTO superadmin_role_id FROM role WHERE name = 'superadmin' LIMIT 1;

  -- Get max sort order
  SELECT COALESCE(MAX(sort_order), 0) INTO max_sort FROM menu;

  -- Insert API Key management menu
  INSERT INTO menu (name, path, icon, parent_id, sort_order, is_active)
  VALUES ('API Key 관리', '/settings/api-keys', 'Key', settings_menu_id, max_sort + 1, true)
  ON CONFLICT DO NOTHING;

  INSERT INTO menu (name, path, icon, parent_id, sort_order, is_active)
  VALUES ('API 문서', '/settings/api-docs', 'BookOpen', settings_menu_id, max_sort + 2, true)
  ON CONFLICT DO NOTHING;

  INSERT INTO menu (name, path, icon, parent_id, sort_order, is_active)
  VALUES ('API Playground', '/settings/api-playground', 'PlayCircle', settings_menu_id, max_sort + 3, true)
  ON CONFLICT DO NOTHING;

  -- Assign menus to superadmin role
  IF superadmin_role_id IS NOT NULL THEN
    INSERT INTO role_menu (role_id, menu_id)
    SELECT superadmin_role_id, id FROM menu
    WHERE path IN ('/settings/api-keys', '/settings/api-docs', '/settings/api-playground')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- Scheduler jobs for cleanup
INSERT INTO scheduler_job (name, job_type, cron_expression, description, config, is_active, timeout_seconds, max_retries, retry_delay_seconds)
VALUES
  ('Rate Counter 정리', 'RATE_COUNTER_CLEANUP', '0 * * * *', '만료된 API rate counter 레코드를 정리합니다.', '{}', true, 60, 1, 30),
  ('API 사용 로그 정리', 'API_USAGE_LOG_CLEANUP', '0 3 * * 0', '보관 기간이 지난 API 사용 로그를 정리합니다.', '{"retention_days": 90}', true, 300, 2, 60)
ON CONFLICT DO NOTHING;
