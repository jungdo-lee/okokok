-- 028: Seed scheduler default jobs, menu, role_menu, and system_config

-- 1. Insert default scheduler jobs (inactive by default)
INSERT INTO scheduler_job (name, job_type, cron_expression, description, config, is_active)
VALUES
  ('미디어 정리', 'MEDIA_CLEANUP', '0 3 * * *', '참조되지 않는 미디어 파일을 정리합니다.', '{"retention_days": 30}', false),
  ('감사 로그 정리', 'AUDIT_LOG_CLEANUP', '0 4 * * 0', '오래된 활동 로그를 정리합니다.', '{"retention_days": 90}', false),
  ('가입 거절 정리', 'REGISTRATION_CLEANUP', '0 5 1 * *', '거절된 관리자 가입 신청을 정리합니다.', '{"retention_days": 30}', false),
  ('버전 정리', 'VERSION_CLEANUP', '0 2 * * *', '오래된 컨텐츠 버전을 정리합니다.', '{"keep_versions": 10}', false),
  ('실행 이력 정리', 'EXECUTION_CLEANUP', '0 1 * * 0', '오래된 스케줄러 실행 이력을 정리합니다.', '{"retention_days": 30}', false);

-- 2. Insert scheduler menu
INSERT INTO menu (name, path, icon, sort_order, is_active, parent_id)
VALUES ('작업 스케줄러', '/scheduler', 'Timer', 27, true, NULL)
ON CONFLICT DO NOTHING;

-- 3. Assign scheduler menu to SUPERADMIN role
INSERT INTO role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM role r, menu m
WHERE r.name = 'superadmin' AND m.path = '/scheduler'
ON CONFLICT DO NOTHING;

-- 4. Insert system_config entries for scheduler
INSERT INTO system_config (config_key, config_value, value_type, category, label, description)
VALUES
  ('scheduler.enabled', '"true"'::jsonb, 'BOOLEAN', 'scheduler', '스케줄러 활성화', '작업 스케줄러 활성화 여부'),
  ('scheduler.tick_interval_seconds', '60'::jsonb, 'NUMBER', 'scheduler', '틱 간격(초)', '스케줄러 틱 간격(초 단위)'),
  ('scheduler.max_concurrent_jobs', '5'::jsonb, 'NUMBER', 'scheduler', '최대 동시 실행', '최대 동시 실행 가능한 작업 수'),
  ('scheduler.execution_retention_days', '30'::jsonb, 'NUMBER', 'scheduler', '실행 이력 보관일', '실행 이력 보관 기간(일)')
ON CONFLICT (config_key) DO NOTHING;
