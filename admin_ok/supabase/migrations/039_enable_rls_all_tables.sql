-- ============================================================================
-- Migration 039: Enable RLS on all public schema tables
-- ============================================================================
-- Problem: 32 tables exposed to PostgREST without RLS
-- Impact: anon key로 직접 접근 시 모든 데이터 무제한 조회/수정 가능
-- Solution: 모든 테이블에 RLS 활성화 + service_role은 기존대로 우회
-- ============================================================================

-- ============================================================================
-- PHASE 1: Enable RLS on ALL tables (즉시 보안 강화)
-- ============================================================================
-- service_role 키는 RLS를 자동 우회하므로 기존 코드 영향 없음
-- anon 키로 직접 접근 시 모든 테이블 차단됨 (정책 없으면 기본 DENY)

-- [Admin/RBAC]
ALTER TABLE public.role ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_login_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_registration_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_menu ENABLE ROW LEVEL SECURITY;

-- [Content Management]
ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_type ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_locale ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_approval ENABLE ROW LEVEL SECURITY;

-- [Media Management]
ALTER TABLE public.media_folder ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_file ENABLE ROW LEVEL SECURITY;

-- [System Configuration]
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_alert ENABLE ROW LEVEL SECURITY;

-- [Scheduler]
ALTER TABLE public.scheduler_job ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduler_execution ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scheduler_heartbeat ENABLE ROW LEVEL SECURITY;

-- [API Management]
ALTER TABLE public.api_key ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_key_usage_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_key_rate_counter ENABLE ROW LEVEL SECURITY;

-- [Notifications]
ALTER TABLE public.notification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_channel_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_delivery_log ENABLE ROW LEVEL SECURITY;

-- [Public Subscriber]
ALTER TABLE public.public_subscriber ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_subscriber_token ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_subscriber_preference ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_user_content_state ENABLE ROW LEVEL SECURITY;

-- [Search]
ALTER TABLE public.content_search_index ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- PHASE 2: anon 키 읽기 정책 (공개 콘텐츠용)
-- ============================================================================
-- 현재 모든 public API가 service_role을 사용하므로 즉시 필요하지 않지만,
-- anon 키로 전환 시 또는 PostgREST 직접 접근 허용 시를 위한 방어적 정책

-- 공개 콘텐츠 읽기: published 상태만
CREATE POLICY "anon_select_published_content"
  ON public.content
  FOR SELECT
  TO anon
  USING (status = 'published');

-- 활성 콘텐츠 타입 읽기
CREATE POLICY "anon_select_active_content_types"
  ON public.content_type
  FOR SELECT
  TO anon
  USING (is_active = true);

-- 공개 미디어 파일 읽기
CREATE POLICY "anon_select_media_files"
  ON public.media_file
  FOR SELECT
  TO anon
  USING (true);

-- 완료된 번역 읽기
CREATE POLICY "anon_select_completed_locales"
  ON public.content_locale
  FOR SELECT
  TO anon
  USING (translation_status = 'COMPLETE');

-- 검색 인덱스: published만
CREATE POLICY "anon_select_published_search_index"
  ON public.content_search_index
  FOR SELECT
  TO anon
  USING (status = 'published');

-- ============================================================================
-- PHASE 3: 구독자 자기 데이터 접근 정책 (향후 anon 키 전환 대비)
-- ============================================================================
-- 주의: 현재 Supabase Auth를 사용하지 않으므로 이 정책들은 방어적 목적
-- subscriber_id 기반 RLS는 Supabase Auth + JWT claims 도입 시 활성화

-- 구독자: 자기 device_id로만 접근 (device_id 기반 식별)
-- 현재 구조에서는 anon 키로 subscriber 테이블 접근 차단이 적절
-- service_role이 모든 subscriber 작업을 처리

-- ============================================================================
-- 검증 쿼리 (마이그레이션 후 실행하여 확인)
-- ============================================================================
-- SELECT schemaname, tablename, rowsecurity
-- FROM pg_tables
-- WHERE schemaname = 'public'
-- ORDER BY tablename;
--
-- 모든 테이블의 rowsecurity 컬럼이 true여야 함
