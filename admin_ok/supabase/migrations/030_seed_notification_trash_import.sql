-- 030: Seed menus, role_menu, system_config, and scheduler jobs for Features J, K, L

-- 1. Insert notification menu (accessible to all logged-in users, but menu visibility controlled by role_menu)
INSERT INTO menu (name, path, icon, sort_order, is_active, parent_id)
VALUES ('알림', '/notifications', 'Bell', 28, true, NULL)
ON CONFLICT DO NOTHING;

-- Assign notification menu to all roles
INSERT INTO role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM role r, menu m
WHERE r.name IN ('superadmin', 'admin', 'manager', 'viewer') AND m.path = '/notifications'
ON CONFLICT DO NOTHING;

-- 2. Insert trash menu
INSERT INTO menu (name, path, icon, sort_order, is_active, parent_id)
VALUES ('휴지통', '/trash', 'Trash2', 29, true, NULL)
ON CONFLICT DO NOTHING;

-- Assign trash menu to manager and above
INSERT INTO role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM role r, menu m
WHERE r.name IN ('superadmin', 'admin', 'manager') AND m.path = '/trash'
ON CONFLICT DO NOTHING;

-- 3. Insert system_config entries for notifications
INSERT INTO system_config (config_key, config_value, value_type, category, label, description)
VALUES
  ('notification.slack.enabled', 'false'::jsonb, 'BOOLEAN', 'notification', 'Slack 알림 활성화', 'Slack Webhook 발송 활성화 여부'),
  ('notification.slack.webhook_url', '""'::jsonb, 'STRING', 'notification', 'Slack Webhook URL', 'Slack Webhook URL'),
  ('notification.slack.events', '"CONTENT_REVIEW_REQUESTED,CONTENT_REJECTED,ADMIN_REGISTERED,JOB_FAILED,JOB_TIMEOUT,SECURITY_ALERT"'::jsonb, 'STRING', 'notification', 'Slack 발송 이벤트', 'Slack으로 발송할 이벤트 유형 (콤마 구분)'),
  ('notification.polling_interval_seconds', '30'::jsonb, 'NUMBER', 'notification', '폴링 주기(초)', '인앱 알림 polling 주기'),
  ('notification.retention_days', '90'::jsonb, 'NUMBER', 'notification', '알림 보존 기간(일)', '알림 보존 기간'),
  ('notification.slack.rate_limit_per_minute', '10'::jsonb, 'NUMBER', 'notification', 'Slack 분당 발송 제한', 'Slack 분당 발송 제한')
ON CONFLICT (config_key) DO NOTHING;

-- 4. Insert system_config entries for trash
INSERT INTO system_config (config_key, config_value, value_type, category, label, description)
VALUES
  ('trash.content_retention_days', '30'::jsonb, 'NUMBER', 'trash', '컨텐츠 보존 기간(일)', '컨텐츠 휴지통 보존 기간 (일)'),
  ('trash.media_retention_days', '30'::jsonb, 'NUMBER', 'trash', '미디어 보존 기간(일)', '미디어 휴지통 보존 기간 (일)'),
  ('trash.allow_permanent_delete', 'true'::jsonb, 'BOOLEAN', 'trash', '수동 영구 삭제 허용', '수동 영구 삭제 허용 여부')
ON CONFLICT (config_key) DO NOTHING;

-- 5. Insert system_config entries for import/export
INSERT INTO system_config (config_key, config_value, value_type, category, label, description)
VALUES
  ('import.max_rows', '1000'::jsonb, 'NUMBER', 'import', '최대 행 수', 'Import 최대 행 수'),
  ('import.max_file_size_mb', '10'::jsonb, 'NUMBER', 'import', '최대 파일 크기(MB)', 'Import 최대 파일 크기 (MB)'),
  ('import.temp_retention_minutes', '30'::jsonb, 'NUMBER', 'import', '임시 파일 보존(분)', '임시 파일 보존 시간 (분)'),
  ('export.max_rows', '10000'::jsonb, 'NUMBER', 'export', '최대 행 수', 'Export 최대 행 수'),
  ('export.background_threshold', '1000'::jsonb, 'NUMBER', 'export', '백그라운드 임계값', '백그라운드 생성 임계값')
ON CONFLICT (config_key) DO NOTHING;

-- 6. Insert scheduler jobs for trash and notification cleanup
INSERT INTO scheduler_job (name, job_type, cron_expression, description, config, is_active)
VALUES
  ('휴지통 정리', 'TRASH_CLEANUP', '0 2 * * *', '보존 기간 경과된 휴지통 항목을 영구 삭제합니다.', '{"content_retention_days": 30, "media_retention_days": 30, "batch_size": 100}', false),
  ('알림 정리', 'NOTIFICATION_CLEANUP', '0 3 * * 0', '보존 기간 경과된 알림을 삭제합니다.', '{"retention_days": 90}', false)
ON CONFLICT DO NOTHING;
