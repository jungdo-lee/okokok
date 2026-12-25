-- Seed system configuration values

-- Auth Settings
INSERT INTO public.system_config (config_key, config_value, value_type, category, label, description, default_value, validation, sort_order) VALUES
('auth.max_failed_attempts', '5', 'NUMBER', 'auth', '최대 로그인 실패 횟수', '계정 잠금까지 허용되는 로그인 실패 횟수', '5', '{"min": 3, "max": 20}', 1),
('auth.lock_duration_minutes', '30', 'NUMBER', 'auth', '계정 잠금 시간(분)', '로그인 실패 잠금 해제까지 대기 시간', '30', '{"min": 5, "max": 1440}', 2),
('auth.access_token_expiry_minutes', '15', 'NUMBER', 'auth', 'Access Token 만료(분)', 'JWT Access Token 유효 시간', '15', '{"min": 5, "max": 120}', 3),
('auth.refresh_token_expiry_days', '7', 'NUMBER', 'auth', 'Refresh Token 만료(일)', 'JWT Refresh Token 유효 기간', '7', '{"min": 1, "max": 30}', 4),
('auth.password_min_length', '8', 'NUMBER', 'auth', '비밀번호 최소 길이', '비밀번호에 요구되는 최소 문자 수', '8', '{"min": 6, "max": 32}', 5);

-- Security Settings
INSERT INTO public.system_config (config_key, config_value, value_type, category, label, description, default_value, validation, sort_order) VALUES
('security.off_hours_start', '22', 'NUMBER', 'security', '비업무시간 시작', '비업무시간 알림 시작 시각 (24시 기준)', '22', '{"min": 0, "max": 23}', 1),
('security.off_hours_end', '6', 'NUMBER', 'security', '비업무시간 종료', '비업무시간 알림 종료 시각 (24시 기준)', '6', '{"min": 0, "max": 23}', 2),
('security.bulk_delete_threshold', '10', 'NUMBER', 'security', '대량 삭제 임계값', '보안 알림을 트리거하는 최소 삭제 수', '10', '{"min": 3, "max": 100}', 3),
('security.enable_off_hours_alert', 'true', 'BOOLEAN', 'security', '비업무시간 알림 활성화', '비업무시간 로그인 시 보안 알림 생성 여부', 'true', null, 4);

-- Media Settings
INSERT INTO public.system_config (config_key, config_value, value_type, category, label, description, default_value, validation, sort_order) VALUES
('media.max_file_size_mb', '10', 'NUMBER', 'media', '최대 파일 크기(MB)', '업로드 허용 최대 파일 크기', '10', '{"min": 1, "max": 100}', 1),
('media.allowed_image_types', '["image/jpeg","image/png","image/gif","image/webp","image/svg+xml"]', 'ARRAY', 'media', '허용 이미지 타입', '업로드 가능한 이미지 MIME 타입', '["image/jpeg","image/png","image/gif","image/webp","image/svg+xml"]', null, 2),
('media.allowed_doc_types', '["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]', 'ARRAY', 'media', '허용 문서 타입', '업로드 가능한 문서 MIME 타입', '["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]', null, 3),
('media.thumbnail_width', '300', 'NUMBER', 'media', '썸네일 너비', '자동 생성 썸네일 너비(px)', '300', '{"min": 100, "max": 800}', 4),
('media.thumbnail_height', '300', 'NUMBER', 'media', '썸네일 높이', '자동 생성 썸네일 높이(px)', '300', '{"min": 100, "max": 800}', 5);

-- API Settings
INSERT INTO public.system_config (config_key, config_value, value_type, category, label, description, default_value, validation, sort_order) VALUES
('api.rate_limit_per_minute', '60', 'NUMBER', 'api', 'API Rate Limit (분당)', 'Public API 분당 요청 제한', '60', '{"min": 10, "max": 1000}', 1),
('api.require_api_key', 'false', 'BOOLEAN', 'api', 'API Key 필수', 'Public API에 API Key 인증 필요 여부', 'false', null, 2),
('api.cors_allowed_origins', '["*"]', 'ARRAY', 'api', 'CORS 허용 Origin', '허용되는 CORS Origin 목록', '["*"]', null, 3);

-- Content Settings
INSERT INTO public.system_config (config_key, config_value, value_type, category, label, description, default_value, validation, sort_order) VALUES
('content.version.max_count', '50', 'NUMBER', 'content', '최대 버전 수', '컨텐츠당 유지할 최대 버전 수', '50', '{"min": 10, "max": 200}', 1),
('content.version.auto_save', 'true', 'BOOLEAN', 'content', '자동 버전 저장', '컨텐츠 저장 시 자동으로 버전 생성', 'true', null, 2),
('content.default_status', '"draft"', 'STRING', 'content', '기본 상태', '새 컨텐츠의 기본 상태', '"draft"', null, 3);

-- i18n Settings
INSERT INTO public.system_config (config_key, config_value, value_type, category, label, description, default_value, validation, sort_order) VALUES
('i18n.default_locale', '"ko"', 'STRING', 'i18n', '기본 언어', '시스템 기본 언어', '"ko"', null, 1),
('i18n.supported_locales', '["ko","en"]', 'ARRAY', 'i18n', '지원 언어', '시스템에서 지원하는 언어 목록', '["ko","en"]', null, 2),
('i18n.auto_needs_update', 'true', 'BOOLEAN', 'i18n', '자동 번역 상태 갱신', '기본 언어 수정 시 다른 언어를 NEEDS_UPDATE로 자동 변경', 'true', null, 3);

-- Seed menus for Settings and Schedules
INSERT INTO public.menu (name, path, icon, sort_order, is_active, parent_id)
SELECT '시스템 설정', '/settings', 'Settings', 90, true, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.menu WHERE path = '/settings');

INSERT INTO public.menu (name, path, icon, sort_order, is_active, parent_id)
SELECT '예약 관리', '/schedules', 'Calendar', 55, true, NULL
WHERE NOT EXISTS (SELECT 1 FROM public.menu WHERE path = '/schedules');

-- Role permissions for new menus (SUPERADMIN + ADMIN)
INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM public.role r, public.menu m
WHERE r.name IN ('superadmin', 'admin') AND m.path = '/settings'
ON CONFLICT DO NOTHING;

INSERT INTO public.role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM public.role r, public.menu m
WHERE r.name IN ('superadmin', 'admin', 'manager') AND m.path = '/schedules'
ON CONFLICT DO NOTHING;
