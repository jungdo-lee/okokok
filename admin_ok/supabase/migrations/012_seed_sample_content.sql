-- ============================================================
-- Seed sample content types and content data
-- ============================================================

-- 1) 공지사항 (Notice) content type
INSERT INTO public.content_type (id, name, code, description, field_schema, search_config, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000101',
  '공지사항',
  'notice',
  '사이트 공지사항을 관리합니다.',
  '[
    {"name": "title", "label": "제목", "type": "text", "required": true, "placeholder": "공지 제목을 입력하세요"},
    {"name": "category", "label": "분류", "type": "select", "required": true, "options": ["일반", "긴급", "점검", "이벤트"]},
    {"name": "content", "label": "내용", "type": "richtext", "required": true},
    {"name": "is_pinned", "label": "상단 고정", "type": "boolean"},
    {"name": "start_date", "label": "게시 시작일", "type": "date", "required": true},
    {"name": "end_date", "label": "게시 종료일", "type": "date"},
    {"name": "attachment", "label": "첨부파일", "type": "file", "placeholder": "파일 URL"}
  ]'::jsonb,
  '[
    {"field": "title", "label": "제목 검색", "type": "text"},
    {"field": "category", "label": "분류", "type": "select"},
    {"field": "is_pinned", "label": "상단 고정", "type": "boolean"},
    {"field": "start_date", "label": "게시일", "type": "dateRange"}
  ]'::jsonb,
  true
)
ON CONFLICT (code) DO NOTHING;

-- 2) 이벤트 (Event) content type
INSERT INTO public.content_type (id, name, code, description, field_schema, search_config, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000102',
  '이벤트',
  'event',
  '프로모션 및 이벤트를 관리합니다.',
  '[
    {"name": "title", "label": "이벤트명", "type": "text", "required": true, "placeholder": "이벤트 이름"},
    {"name": "description", "label": "설명", "type": "textarea", "required": true},
    {"name": "event_type", "label": "이벤트 유형", "type": "select", "required": true, "options": ["할인", "쿠폰", "경품", "포인트", "기타"]},
    {"name": "thumbnail", "label": "썸네일 이미지", "type": "image", "placeholder": "이미지 URL"},
    {"name": "start_date", "label": "시작일시", "type": "datetime", "required": true},
    {"name": "end_date", "label": "종료일시", "type": "datetime", "required": true},
    {"name": "target_url", "label": "랜딩 URL", "type": "url", "placeholder": "https://"},
    {"name": "max_participants", "label": "최대 참여자 수", "type": "number"},
    {"name": "tags", "label": "태그", "type": "multiselect", "options": ["신규회원", "전체회원", "VIP", "모바일전용", "기간한정"]}
  ]'::jsonb,
  '[
    {"field": "title", "label": "이벤트명", "type": "text"},
    {"field": "event_type", "label": "이벤트 유형", "type": "select"},
    {"field": "start_date", "label": "기간", "type": "dateRange"}
  ]'::jsonb,
  true
)
ON CONFLICT (code) DO NOTHING;

-- 3) FAQ content type
INSERT INTO public.content_type (id, name, code, description, field_schema, search_config, is_active)
VALUES (
  '00000000-0000-0000-0000-000000000103',
  'FAQ',
  'faq',
  '자주 묻는 질문을 관리합니다.',
  '[
    {"name": "question", "label": "질문", "type": "text", "required": true, "placeholder": "질문을 입력하세요"},
    {"name": "answer", "label": "답변", "type": "richtext", "required": true},
    {"name": "category", "label": "분류", "type": "select", "required": true, "options": ["회원", "결제", "배송", "환불", "기타"]},
    {"name": "sort_order", "label": "정렬순서", "type": "number"}
  ]'::jsonb,
  '[
    {"field": "question", "label": "질문 검색", "type": "text"},
    {"field": "category", "label": "분류", "type": "select"}
  ]'::jsonb,
  true
)
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- Sample content for 공지사항
-- ============================================================
INSERT INTO public.content (content_type_id, status, data)
VALUES
(
  '00000000-0000-0000-0000-000000000101',
  'published',
  '{
    "title": "서비스 정기 점검 안내",
    "category": "점검",
    "content": "<p>안녕하세요. 서비스 안정화를 위한 정기 점검이 진행됩니다.</p><ul><li>일시: 2025-02-15 02:00 ~ 06:00</li><li>대상: 전체 서비스</li></ul><p>이용에 불편을 드려 죄송합니다.</p>",
    "is_pinned": true,
    "start_date": "2025-02-10",
    "end_date": "2025-02-28",
    "attachment": ""
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000101',
  'published',
  '{
    "title": "개인정보 처리방침 변경 안내",
    "category": "일반",
    "content": "<p>개인정보 처리방침이 아래와 같이 변경됩니다.</p><p>시행일: 2025-03-01</p><p>자세한 내용은 첨부파일을 확인해 주세요.</p>",
    "is_pinned": false,
    "start_date": "2025-02-01",
    "end_date": "",
    "attachment": "https://example.com/docs/privacy_v2.pdf"
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000101',
  'published',
  '{
    "title": "2025년 설 연휴 고객센터 운영 안내",
    "category": "일반",
    "content": "<p>설 연휴 기간 고객센터 운영 일정을 안내드립니다.</p><p>1/27(월)~1/29(수): 휴무<br/>1/30(목)부터 정상 운영</p>",
    "is_pinned": false,
    "start_date": "2025-01-20",
    "end_date": "2025-01-30",
    "attachment": ""
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000101',
  'draft',
  '{
    "title": "[긴급] 결제 시스템 장애 복구 완료",
    "category": "긴급",
    "content": "<p>2025-02-08 발생한 결제 시스템 장애가 복구되었습니다.</p><p>장애 시간: 14:30 ~ 15:45</p><p>불편을 드려 죄송합니다.</p>",
    "is_pinned": true,
    "start_date": "2025-02-08",
    "end_date": "",
    "attachment": ""
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000101',
  'archived',
  '{
    "title": "2024년 연말 이벤트 당첨자 발표",
    "category": "이벤트",
    "content": "<p>2024년 연말 이벤트에 참여해 주셔서 감사합니다.</p><p>당첨자 명단은 첨부파일을 확인해 주세요.</p>",
    "is_pinned": false,
    "start_date": "2025-01-05",
    "end_date": "2025-01-31",
    "attachment": "https://example.com/docs/winners_2024.pdf"
  }'::jsonb
);

-- ============================================================
-- Sample content for 이벤트
-- ============================================================
INSERT INTO public.content (content_type_id, status, data)
VALUES
(
  '00000000-0000-0000-0000-000000000102',
  'published',
  '{
    "title": "신규 회원 가입 특별 할인",
    "description": "신규 가입 회원을 대상으로 첫 구매 시 20% 할인 쿠폰을 제공합니다.",
    "event_type": "쿠폰",
    "thumbnail": "https://picsum.photos/seed/event1/800/400",
    "start_date": "2025-02-01T00:00",
    "end_date": "2025-03-31T23:59",
    "target_url": "https://example.com/signup",
    "max_participants": 1000,
    "tags": ["신규회원", "기간한정"]
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000102',
  'published',
  '{
    "title": "VIP 전용 포인트 2배 적립",
    "description": "VIP 등급 고객님께 한 달간 구매 금액의 포인트를 2배로 적립해 드립니다.",
    "event_type": "포인트",
    "thumbnail": "https://picsum.photos/seed/event2/800/400",
    "start_date": "2025-02-10T00:00",
    "end_date": "2025-03-10T23:59",
    "target_url": "",
    "max_participants": 0,
    "tags": ["VIP"]
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000102',
  'draft',
  '{
    "title": "모바일 앱 출석체크 경품 이벤트",
    "description": "매일 모바일 앱으로 출석체크하면 추첨을 통해 경품을 드립니다. 에어팟, 스타벅스 기프티콘 등 다양한 상품!",
    "event_type": "경품",
    "thumbnail": "https://picsum.photos/seed/event3/800/400",
    "start_date": "2025-03-01T00:00",
    "end_date": "2025-03-31T23:59",
    "target_url": "https://example.com/app-download",
    "max_participants": 5000,
    "tags": ["전체회원", "모바일전용", "기간한정"]
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000102',
  'archived',
  '{
    "title": "2024 블랙프라이데이 최대 50% 할인",
    "description": "블랙프라이데이를 맞이하여 전 상품 최대 50% 할인 이벤트를 진행합니다.",
    "event_type": "할인",
    "thumbnail": "https://picsum.photos/seed/event4/800/400",
    "start_date": "2024-11-25T00:00",
    "end_date": "2024-12-01T23:59",
    "target_url": "https://example.com/blackfriday",
    "max_participants": 0,
    "tags": ["전체회원", "기간한정"]
  }'::jsonb
);

-- ============================================================
-- Sample content for FAQ
-- ============================================================
INSERT INTO public.content (content_type_id, status, data)
VALUES
(
  '00000000-0000-0000-0000-000000000103',
  'published',
  '{
    "question": "회원 탈퇴는 어떻게 하나요?",
    "answer": "<p>마이페이지 > 설정 > 회원 탈퇴에서 진행하실 수 있습니다.</p><p>탈퇴 후 30일간 데이터가 보관되며, 이후 완전히 삭제됩니다.</p>",
    "category": "회원",
    "sort_order": 1
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000103',
  'published',
  '{
    "question": "비밀번호를 분실했어요.",
    "answer": "<p>로그인 페이지에서 <strong>비밀번호 찾기</strong>를 클릭하세요.</p><p>가입 시 등록한 이메일로 비밀번호 재설정 링크가 발송됩니다.</p>",
    "category": "회원",
    "sort_order": 2
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000103',
  'published',
  '{
    "question": "결제 수단은 어떤 것이 있나요?",
    "answer": "<p>다음 결제 수단을 지원합니다:</p><ul><li>신용/체크카드</li><li>무통장 입금</li><li>카카오페이, 네이버페이</li><li>휴대폰 결제</li></ul>",
    "category": "결제",
    "sort_order": 3
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000103',
  'published',
  '{
    "question": "배송 기간은 얼마나 걸리나요?",
    "answer": "<p>일반 배송은 결제 완료 후 2~3 영업일 이내 배송됩니다.</p><p>도서산간 지역은 1~2일 추가 소요될 수 있습니다.</p>",
    "category": "배송",
    "sort_order": 4
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000103',
  'published',
  '{
    "question": "환불 절차가 어떻게 되나요?",
    "answer": "<p>상품 수령 후 7일 이내 교환/환불 신청이 가능합니다.</p><p>마이페이지 > 주문내역에서 환불 신청 후, 상품 반송이 확인되면 3~5 영업일 이내 환불 처리됩니다.</p>",
    "category": "환불",
    "sort_order": 5
  }'::jsonb
),
(
  '00000000-0000-0000-0000-000000000103',
  'draft',
  '{
    "question": "포인트 적립 기준이 어떻게 되나요?",
    "answer": "<p>구매 금액의 1%가 기본 적립됩니다.</p><p>등급별 추가 적립: VIP 2배, GOLD 1.5배</p>",
    "category": "기타",
    "sort_order": 6
  }'::jsonb
);
