-- ============================================================
-- Seed additional content types: 배너, 팝업, 약관
-- with sample content data
-- ============================================================

-- 4) 배너 (Banner) content type
INSERT INTO public.content_type (id, name, code, description, field_schema, search_config, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000104',
  '배너',
  'banner',
  '메인 배너 및 프로모션 배너를 관리합니다.',
  '[
    {"name": "title", "label": "배너명", "type": "text", "required": true, "placeholder": "배너 이름 (관리용)"},
    {"name": "position", "label": "배치 위치", "type": "select", "required": true, "options": ["메인 상단", "메인 중간", "서브 상단", "사이드바", "하단"]},
    {"name": "image_desktop", "label": "데스크탑 이미지", "type": "image", "required": true, "source": "media_library", "placeholder": "1920x600 권장"},
    {"name": "image_mobile", "label": "모바일 이미지", "type": "image", "source": "media_library", "placeholder": "750x750 권장"},
    {"name": "alt_text", "label": "대체 텍스트", "type": "text", "placeholder": "이미지 설명 (접근성)"},
    {"name": "link_url", "label": "링크 URL", "type": "url", "placeholder": "https://"},
    {"name": "link_target", "label": "링크 열기", "type": "select", "options": ["현재 창", "새 창"]},
    {"name": "start_date", "label": "게시 시작일", "type": "datetime", "required": true},
    {"name": "end_date", "label": "게시 종료일", "type": "datetime"},
    {"name": "sort_order", "label": "정렬순서", "type": "number", "placeholder": "숫자가 작을수록 먼저 표시"}
  ]'::jsonb,
  '[
    {"field": "title", "label": "배너명", "type": "text"},
    {"field": "position", "label": "배치 위치", "type": "select"},
    {"field": "start_date", "label": "게시일", "type": "dateRange"}
  ]'::jsonb,
  true
)
ON CONFLICT (code) DO NOTHING;

-- 5) 팝업 (Popup) content type
INSERT INTO public.content_type (id, name, code, description, field_schema, search_config, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000105',
  '팝업',
  'popup',
  '팝업 공지 및 프로모션 팝업을 관리합니다.',
  '[
    {"name": "title", "label": "팝업명", "type": "text", "required": true, "placeholder": "팝업 이름 (관리용)"},
    {"name": "popup_type", "label": "팝업 유형", "type": "select", "required": true, "options": ["이미지", "HTML", "공지"]},
    {"name": "content", "label": "팝업 내용", "type": "richtext"},
    {"name": "image", "label": "팝업 이미지", "type": "image", "source": "media_library", "placeholder": "600x800 권장"},
    {"name": "link_url", "label": "링크 URL", "type": "url", "placeholder": "https://"},
    {"name": "position", "label": "표시 위치", "type": "select", "required": true, "options": ["중앙", "좌측 상단", "우측 상단", "좌측 하단", "우측 하단"]},
    {"name": "width", "label": "팝업 너비(px)", "type": "number", "placeholder": "500"},
    {"name": "height", "label": "팝업 높이(px)", "type": "number", "placeholder": "600"},
    {"name": "show_today_close", "label": "오늘 하루 닫기 표시", "type": "boolean"},
    {"name": "start_date", "label": "게시 시작일", "type": "datetime", "required": true},
    {"name": "end_date", "label": "게시 종료일", "type": "datetime"},
    {"name": "target_page", "label": "표시 페이지", "type": "select", "options": ["전체", "메인", "상품목록", "상품상세", "마이페이지"]}
  ]'::jsonb,
  '[
    {"field": "title", "label": "팝업명", "type": "text"},
    {"field": "popup_type", "label": "팝업 유형", "type": "select"},
    {"field": "start_date", "label": "게시일", "type": "dateRange"}
  ]'::jsonb,
  true
)
ON CONFLICT (code) DO NOTHING;

-- 6) 약관 (Terms/Policy) content type
INSERT INTO public.content_type (id, name, code, description, field_schema, search_config, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000106',
  '약관/정책',
  'terms',
  '이용약관, 개인정보처리방침 등 법적 문서를 관리합니다.',
  '[
    {"name": "title", "label": "약관명", "type": "text", "required": true, "placeholder": "약관/정책 제목"},
    {"name": "terms_type", "label": "약관 유형", "type": "select", "required": true, "options": ["이용약관", "개인정보처리방침", "마케팅 동의", "위치정보 이용약관", "제3자 제공 동의", "기타"]},
    {"name": "version", "label": "버전", "type": "text", "required": true, "placeholder": "v1.0"},
    {"name": "content", "label": "약관 내용", "type": "richtext", "required": true},
    {"name": "effective_date", "label": "시행일", "type": "date", "required": true},
    {"name": "is_required", "label": "필수 동의", "type": "boolean"},
    {"name": "summary", "label": "주요 변경사항 요약", "type": "textarea", "placeholder": "이전 버전 대비 변경사항을 요약해주세요"}
  ]'::jsonb,
  '[
    {"field": "title", "label": "약관명", "type": "text"},
    {"field": "terms_type", "label": "약관 유형", "type": "select"},
    {"field": "effective_date", "label": "시행일", "type": "dateRange"}
  ]'::jsonb,
  true
)
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- Sample content for 배너
-- ============================================================
INSERT INTO public.content (content_type_id, status, data)
VALUES
(
  '00000000-0000-0000-0000-000000000104',
  'published',
  '{
    "title": "2025 봄 시즌 프로모션",
    "position": "메인 상단",
    "image_desktop": "https://picsum.photos/seed/banner1/1920/600",
    "image_mobile": "https://picsum.photos/seed/banner1m/750/750",
    "alt_text": "2025 봄 시즌 최대 30% 할인",
    "link_url": "https://example.com/spring-sale",
    "link_target": "현재 창",
    "start_date": "2025-03-01T00:00",
    "end_date": "2025-04-30T23:59",
    "sort_order": 1
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000104',
  'published',
  '{
    "title": "신규 회원 환영 배너",
    "position": "메인 상단",
    "image_desktop": "https://picsum.photos/seed/banner2/1920/600",
    "image_mobile": "https://picsum.photos/seed/banner2m/750/750",
    "alt_text": "신규 회원 가입 시 5000원 쿠폰 증정",
    "link_url": "https://example.com/signup",
    "link_target": "현재 창",
    "start_date": "2025-01-01T00:00",
    "end_date": "",
    "sort_order": 2
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000104',
  'published',
  '{
    "title": "모바일 앱 다운로드",
    "position": "메인 중간",
    "image_desktop": "https://picsum.photos/seed/banner3/1920/400",
    "image_mobile": "https://picsum.photos/seed/banner3m/750/750",
    "alt_text": "모바일 앱에서 더 편리하게",
    "link_url": "https://example.com/app-download",
    "link_target": "새 창",
    "start_date": "2025-01-15T00:00",
    "end_date": "",
    "sort_order": 1
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000104',
  'draft',
  '{
    "title": "여름 세일 사전 안내",
    "position": "메인 상단",
    "image_desktop": "https://picsum.photos/seed/banner4/1920/600",
    "image_mobile": "https://picsum.photos/seed/banner4m/750/750",
    "alt_text": "여름 세일 곧 시작됩니다",
    "link_url": "https://example.com/summer-sale",
    "link_target": "현재 창",
    "start_date": "2025-06-01T00:00",
    "end_date": "2025-08-31T23:59",
    "sort_order": 1
  }'::jsonb
);

-- ============================================================
-- Sample content for 팝업
-- ============================================================
INSERT INTO public.content (content_type_id, status, data)
VALUES
(
  '00000000-0000-0000-0000-000000000105',
  'published',
  '{
    "title": "설 연휴 배송 안내 팝업",
    "popup_type": "공지",
    "content": "<h3>설 연휴 배송 안내</h3><p>1/25(토) 이후 주문 건은 <strong>2/3(월)</strong>부터 순차 발송됩니다.</p><p>연휴 기간에도 고객센터 채팅 상담은 가능합니다.</p>",
    "image": "",
    "link_url": "",
    "position": "중앙",
    "width": 480,
    "height": 350,
    "show_today_close": true,
    "start_date": "2025-01-20T00:00",
    "end_date": "2025-02-02T23:59",
    "target_page": "전체"
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000105',
  'published',
  '{
    "title": "첫 구매 쿠폰 팝업",
    "popup_type": "이미지",
    "content": "",
    "image": "https://picsum.photos/seed/popup1/600/800",
    "link_url": "https://example.com/coupon/first-buy",
    "position": "중앙",
    "width": 500,
    "height": 650,
    "show_today_close": true,
    "start_date": "2025-02-01T00:00",
    "end_date": "2025-12-31T23:59",
    "target_page": "메인"
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000105',
  'draft',
  '{
    "title": "개인정보처리방침 변경 동의",
    "popup_type": "HTML",
    "content": "<h3>개인정보처리방침 변경 안내</h3><p>2025년 4월 1일부터 개인정보처리방침이 변경됩니다.</p><ul><li>수집 항목 변경</li><li>보유 기간 조정</li><li>제3자 제공 범위 변경</li></ul><p>자세한 내용은 <a href=\"/terms/privacy\">여기</a>에서 확인하세요.</p>",
    "image": "",
    "link_url": "/terms/privacy",
    "position": "중앙",
    "width": 550,
    "height": 500,
    "show_today_close": false,
    "start_date": "2025-03-15T00:00",
    "end_date": "2025-04-15T23:59",
    "target_page": "전체"
  }'::jsonb
);

-- ============================================================
-- Sample content for 약관/정책
-- ============================================================
INSERT INTO public.content (content_type_id, status, data)
VALUES
(
  '00000000-0000-0000-0000-000000000106',
  'published',
  '{
    "title": "서비스 이용약관",
    "terms_type": "이용약관",
    "version": "v2.1",
    "content": "<h2>제1조 (목적)</h2><p>이 약관은 회사가 제공하는 서비스의 이용조건 및 절차, 회사와 회원 간의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.</p><h2>제2조 (정의)</h2><p>1. \"서비스\"란 회사가 제공하는 모든 온라인 서비스를 말합니다.</p><p>2. \"회원\"이란 서비스에 가입하여 이용계약을 체결한 자를 말합니다.</p><h2>제3조 (약관의 효력 및 변경)</h2><p>본 약관은 서비스 화면에 게시하거나 기타의 방법으로 회원에게 공지함으로써 효력이 발생합니다.</p>",
    "effective_date": "2025-01-01",
    "is_required": true,
    "summary": ""
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000106',
  'published',
  '{
    "title": "개인정보 처리방침",
    "terms_type": "개인정보처리방침",
    "version": "v3.0",
    "content": "<h2>1. 개인정보의 수집 및 이용 목적</h2><p>회사는 다음의 목적을 위하여 개인정보를 처리합니다.</p><ul><li>회원 가입 및 관리</li><li>서비스 제공 및 계약의 이행</li><li>마케팅 및 광고 활용</li></ul><h2>2. 수집하는 개인정보 항목</h2><p><strong>필수:</strong> 이름, 이메일, 비밀번호, 휴대폰번호</p><p><strong>선택:</strong> 주소, 생년월일, 성별</p><h2>3. 개인정보의 보유 및 이용기간</h2><p>회원 탈퇴 시까지. 단, 관련 법령에 따라 일정 기간 보존이 필요한 경우 해당 기간 동안 보관합니다.</p>",
    "effective_date": "2025-03-01",
    "is_required": true,
    "summary": "수집 항목에 휴대폰번호 추가, 보유기간 명확화"
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000106',
  'published',
  '{
    "title": "마케팅 정보 수신 동의",
    "terms_type": "마케팅 동의",
    "version": "v1.2",
    "content": "<h2>마케팅 정보 수신 동의</h2><p>회사는 회원님께 다양한 혜택과 정보를 제공하기 위해 아래와 같이 마케팅 정보를 발송할 수 있습니다.</p><h3>수신 채널</h3><ul><li>이메일</li><li>SMS / 카카오톡 알림톡</li><li>앱 푸시 알림</li></ul><h3>발송 내용</h3><p>신규 상품 안내, 할인/이벤트 정보, 맞춤 추천, 뉴스레터</p><p>동의를 거부하실 수 있으며, 거부 시에도 서비스 이용에는 제한이 없습니다.</p>",
    "effective_date": "2025-01-01",
    "is_required": false,
    "summary": "카카오톡 알림톡 채널 추가"
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000106',
  'draft',
  '{
    "title": "위치정보 이용약관",
    "terms_type": "위치정보 이용약관",
    "version": "v1.0",
    "content": "<h2>제1조 (목적)</h2><p>본 약관은 회사가 제공하는 위치기반서비스에 대해 회사와 서비스 이용자 간의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.</p><h2>제2조 (이용 목적)</h2><p>회사는 위치정보를 다음 목적으로 이용합니다:</p><ul><li>주변 매장 검색</li><li>배달 예상 시간 안내</li><li>지역 기반 이벤트 노출</li></ul>",
    "effective_date": "2025-06-01",
    "is_required": false,
    "summary": ""
  }'::jsonb
);
