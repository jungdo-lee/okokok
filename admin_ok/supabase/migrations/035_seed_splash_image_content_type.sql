-- ============================================================
-- Seed splash image content type: 스플래시 이미지
-- with sample content data
-- ============================================================

-- 7) 스플래시 이미지 (Splash Image) content type
INSERT INTO public.content_type (id, name, code, description, field_schema, search_config, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000107',
  '스플래시 이미지',
  'splash_image',
  '앱 시작 시 보여지는 스플래시 이미지를 관리합니다.',
  '[
    {"name": "title", "label": "이미지명", "type": "text", "required": true, "placeholder": "스플래시 이미지 이름 (관리용)"},
    {"name": "image", "label": "스플래시 이미지", "type": "image", "required": true, "source": "media_library", "placeholder": "1080x1920 권장"},
    {"name": "platform", "label": "플랫폼", "type": "select", "required": true, "options": ["전체", "iOS", "Android", "Web"]},
    {"name": "screen_type", "label": "화면 유형", "type": "select", "required": true, "options": ["앱 시작", "로딩", "인트로"]},
    {"name": "display_duration", "label": "표시 시간(초)", "type": "number", "placeholder": "3"},
    {"name": "link_url", "label": "연결 URL", "type": "url", "placeholder": "https://"},
    {"name": "start_date", "label": "게시 시작일", "type": "datetime", "required": true},
    {"name": "end_date", "label": "게시 종료일", "type": "datetime"},
    {"name": "is_skippable", "label": "건너뛰기 허용", "type": "boolean"},
    {"name": "sort_order", "label": "정렬순서", "type": "number", "placeholder": "숫자가 작을수록 먼저 표시"}
  ]'::jsonb,
  '[
    {"field": "title", "label": "이미지명", "type": "text"},
    {"field": "platform", "label": "플랫폼", "type": "select"},
    {"field": "start_date", "label": "게시일", "type": "dateRange"}
  ]'::jsonb,
  true
)
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- Sample content for 스플래시 이미지
-- ============================================================
INSERT INTO public.content (content_type_id, status, data)
VALUES
(
  '00000000-0000-0000-0000-000000000107',
  'published',
  '{
    "title": "앱 시작 메인 스플래시",
    "image": "https://picsum.photos/seed/splash1/1080/1920",
    "platform": "전체",
    "screen_type": "앱 시작",
    "display_duration": 3,
    "link_url": "",
    "start_date": "2025-01-01T00:00",
    "end_date": "",
    "is_skippable": true,
    "sort_order": 1
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000107',
  'published',
  '{
    "title": "신규 서비스 런칭 안내",
    "image": "https://picsum.photos/seed/splash2/1080/1920",
    "platform": "iOS",
    "screen_type": "인트로",
    "display_duration": 5,
    "link_url": "https://example.com/new-service",
    "start_date": "2025-03-01T00:00",
    "end_date": "2025-04-30T23:59",
    "is_skippable": true,
    "sort_order": 2
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000107',
  'draft',
  '{
    "title": "여름 시즌 스플래시",
    "image": "https://picsum.photos/seed/splash3/1080/1920",
    "platform": "전체",
    "screen_type": "앱 시작",
    "display_duration": 3,
    "link_url": "https://example.com/summer-event",
    "start_date": "2025-06-01T00:00",
    "end_date": "2025-08-31T23:59",
    "is_skippable": false,
    "sort_order": 1
  }'::jsonb
);
