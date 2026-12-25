# Web OK - Admin OK Public API Integration Guide

Admin OK CMS의 Public API를 활용하여 웹 서비스를 구축하는 가이드입니다.

---

## 1. API 기본 정보

| 항목 | 값 |
|------|------|
| **Base URL** | `https://your-admin-ok.example.com/api/public/v1` |
| **인증 헤더** | `X-Api-Key` |
| **API Key** | `YOUR_API_KEY` |
| **응답 형식** | JSON |
| **Rate Limit** | 60회/분, 10,000회/일 |

---

## 2. 사용 가능한 컨텐츠 유형

| code | 이름 | 주요 필드 |
|------|------|-----------|
| `notice` | 공지사항 | title, category, content(HTML), is_pinned, start_date, end_date |
| `faq` | FAQ | question, answer(HTML), category, sort_order |
| `banner` | 배너 | title, image_desktop, image_mobile, link_url, position, sort_order |
| `event` | 이벤트 | title, description, event_type, thumbnail, start_date, end_date, tags |
| `terms` | 약관/정책 | title, terms_type, version, content(HTML), effective_date |
| `popup` | 팝업 | title, popup_type, content(HTML), image, link_url, width, height |

---

## 3. API 엔드포인트

### 3.1 컨텐츠 유형 목록

```
GET /api/public/v1/content-types
```

### 3.2 컨텐츠 목록 (페이지네이션)

```
GET /api/public/v1/contents/{typeCode}
```

**Query Parameters:**

| 파라미터 | 기본값 | 설명 |
|----------|--------|------|
| `page` | 1 | 페이지 번호 |
| `limit` | 20 | 페이지당 항목 수 (최대 100) |
| `sort` | -created_at | 정렬 (- 접두사 = 내림차순) |
| `fields` | 전체 | 반환할 필드 선택 (콤마 구분) |
| `locale` | ko | 다국어 조회 |

**필터 연산자:**

| 파라미터 | 예시 | 설명 |
|----------|------|------|
| `filter[field]` | `filter[category]=일반` | 일치 |
| `filter[field_contains]` | `filter[title_contains]=안내` | 포함 (대소문자 무시) |
| `filter[field_ne]` | `filter[category_ne]=점검` | 불일치 |
| `filter[field_gt]` | `filter[sort_order_gt]=5` | 초과 |
| `filter[field_gte]` | `filter[sort_order_gte]=5` | 이상 |
| `filter[field_lt]` | `filter[sort_order_lt]=10` | 미만 |
| `filter[field_in]` | `filter[category_in]=일반,이벤트` | 다중 값 |
| `filter[field_exists]` | `filter[attachment_exists]=true` | 존재 여부 |

### 3.3 컨텐츠 상세

```
GET /api/public/v1/contents/{typeCode}/{id}
```

### 3.4 컨텐츠 Slug 조회

```
GET /api/public/v1/contents/{typeCode}/slug/{slug}
```

### 3.5 미디어 메타데이터

```
GET /api/public/v1/media/{id}
```

### 3.6 이미지 리사이즈

```
GET /api/public/v1/media/{id}/resize?w=400&h=300&format=webp&q=80
```

| 파라미터 | 설명 | 범위 |
|----------|------|------|
| `w` | 너비 | 1-3000 |
| `h` | 높이 | 1-3000 |
| `format` | 형식 | webp, jpeg, png, avif |
| `q` | 품질 | 1-100 (기본 80) |
| `fit` | 맞춤 | cover, contain, fill |

---

## 4. 응답 형식

### 목록 응답

```json
{
  "success": true,
  "data": {
    "data": [ ... ],
    "total": 10,
    "page": 1,
    "limit": 20,
    "total_pages": 1
  }
}
```

### 상세 응답

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "data": { "title": "...", "content": "..." },
    "status": "published",
    "created_at": "2026-02-11T13:15:36Z",
    "updated_at": "2026-02-11T13:15:36Z"
  }
}
```

### 에러 응답

```json
{
  "success": false,
  "error": "에러 메시지"
}
```

| 상태 코드 | 의미 |
|-----------|------|
| 200 | 성공 |
| 304 | 변경 없음 (ETag 캐시) |
| 403 | 권한 없음 / Scope 제한 |
| 404 | 리소스 없음 |
| 429 | Rate Limit 초과 (Retry-After 헤더 확인) |

---

## 5. 구현 예제

### 5.1 API 클라이언트 (TypeScript)

```typescript
// lib/api.ts
const API_BASE = 'https://your-admin-ok.example.com/api/public/v1';
const API_KEY = process.env.NEXT_PUBLIC_ADMIN_OK_API_KEY!;

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

interface PaginatedData<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

interface ContentItem {
  id: string;
  data: Record<string, any>;
  status: string;
  created_at: string;
  updated_at: string;
}

async function fetchAPI<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${API_BASE}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const res = await fetch(url.toString(), {
    headers: { 'X-Api-Key': API_KEY },
    next: { revalidate: 60 }, // Next.js ISR: 60초 캐시
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status}`);
  }

  const json: ApiResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error || 'Unknown error');
  }

  return json.data!;
}

// --- 공지사항 ---
export async function getNotices(page = 1, limit = 10) {
  return fetchAPI<PaginatedData<ContentItem>>('/contents/notice', {
    page: String(page),
    limit: String(limit),
    sort: '-is_pinned,-created_at', // 고정글 우선
  });
}

export async function getNotice(id: string) {
  return fetchAPI<ContentItem>(`/contents/notice/${id}`);
}

// --- FAQ ---
export async function getFAQs(category?: string) {
  const params: Record<string, string> = { sort: 'sort_order', limit: '100' };
  if (category) params['filter[category]'] = category;
  return fetchAPI<PaginatedData<ContentItem>>('/contents/faq', params);
}

// --- 배너 ---
export async function getBanners(position?: string) {
  const params: Record<string, string> = { sort: 'sort_order', limit: '20' };
  if (position) params['filter[position]'] = position;
  return fetchAPI<PaginatedData<ContentItem>>('/contents/banner', params);
}

// --- 이벤트 ---
export async function getEvents(page = 1) {
  return fetchAPI<PaginatedData<ContentItem>>('/contents/event', {
    page: String(page),
    limit: '12',
    sort: '-start_date',
  });
}

// --- 약관 ---
export async function getTerms(type: string) {
  return fetchAPI<PaginatedData<ContentItem>>('/contents/terms', {
    'filter[terms_type]': type,
    sort: '-effective_date',
    limit: '1',
  });
}

// --- 팝업 ---
export async function getActivePopups() {
  return fetchAPI<PaginatedData<ContentItem>>('/contents/popup', {
    sort: '-created_at',
    limit: '10',
  });
}
```

### 5.2 공지사항 페이지 (Next.js)

```tsx
// app/notices/page.tsx
import { getNotices } from '@/lib/api';

export default async function NoticesPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Number(searchParams.page) || 1;
  const { data: notices, total, total_pages } = await getNotices(page);

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">공지사항</h1>

      <ul className="divide-y">
        {notices.map((item) => (
          <li key={item.id} className="py-4">
            <a href={`/notices/${item.id}`} className="block hover:bg-gray-50 -mx-4 px-4 py-2 rounded">
              <div className="flex items-center gap-2">
                {item.data.is_pinned && (
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">고정</span>
                )}
                <span className="text-xs text-gray-500">{item.data.category}</span>
              </div>
              <h2 className="font-medium mt-1">{item.data.title}</h2>
              <time className="text-sm text-gray-400">
                {new Date(item.created_at).toLocaleDateString('ko-KR')}
              </time>
            </a>
          </li>
        ))}
      </ul>

      {/* 페이지네이션 */}
      {total_pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: total_pages }, (_, i) => (
            <a
              key={i}
              href={`/notices?page=${i + 1}`}
              className={`px-3 py-1 rounded ${page === i + 1 ? 'bg-black text-white' : 'bg-gray-100'}`}
            >
              {i + 1}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
```

### 5.3 공지사항 상세 페이지

```tsx
// app/notices/[id]/page.tsx
import { getNotice } from '@/lib/api';

export default async function NoticeDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const notice = await getNotice(params.id);

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <a href="/notices" className="text-sm text-gray-500 hover:underline">
        &larr; 목록으로
      </a>

      <article className="mt-4">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span>{notice.data.category}</span>
          <span>&middot;</span>
          <time>{new Date(notice.created_at).toLocaleDateString('ko-KR')}</time>
        </div>

        <h1 className="text-2xl font-bold mt-2">{notice.data.title}</h1>

        {/* HTML 컨텐츠 렌더링 */}
        <div
          className="prose mt-6"
          dangerouslySetInnerHTML={{ __html: notice.data.content }}
        />

        {notice.data.attachment && (
          <div className="mt-6 p-4 bg-gray-50 rounded">
            <a href={notice.data.attachment} className="text-blue-600 hover:underline" target="_blank">
              첨부파일 다운로드
            </a>
          </div>
        )}
      </article>
    </div>
  );
}
```

### 5.4 FAQ 아코디언

```tsx
// app/faq/page.tsx
import { getFAQs } from '@/lib/api';

export default async function FAQPage() {
  const { data: faqs } = await getFAQs();

  // 카테고리별 그룹핑
  const grouped = faqs.reduce((acc, item) => {
    const cat = item.data.category || '기타';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {} as Record<string, typeof faqs>);

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">자주 묻는 질문</h1>

      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} className="mb-8">
          <h2 className="text-lg font-semibold mb-3 text-gray-700">{category}</h2>
          <div className="space-y-2">
            {items.map((item) => (
              <details key={item.id} className="border rounded-lg">
                <summary className="px-4 py-3 cursor-pointer font-medium hover:bg-gray-50">
                  {item.data.question}
                </summary>
                <div
                  className="px-4 py-3 border-t prose prose-sm"
                  dangerouslySetInnerHTML={{ __html: item.data.answer }}
                />
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
```

### 5.5 배너 슬라이더

```tsx
// components/BannerSlider.tsx
'use client';

import { useState, useEffect } from 'react';

interface Banner {
  id: string;
  data: {
    title: string;
    image_desktop: string;
    image_mobile: string;
    alt_text: string;
    link_url: string;
    link_target: string;
  };
}

export default function BannerSlider({ banners }: { banners: Banner[] }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (banners.length === 0) return null;

  const banner = banners[current];

  return (
    <div className="relative overflow-hidden rounded-xl">
      <a
        href={banner.data.link_url}
        target={banner.data.link_target === '새 탭' ? '_blank' : '_self'}
      >
        {/* 데스크탑 이미지 */}
        <img
          src={banner.data.image_desktop}
          alt={banner.data.alt_text}
          className="hidden md:block w-full h-auto"
        />
        {/* 모바일 이미지 */}
        <img
          src={banner.data.image_mobile || banner.data.image_desktop}
          alt={banner.data.alt_text}
          className="md:hidden w-full h-auto"
        />
      </a>

      {/* 인디케이터 */}
      {banners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {banners.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-2 h-2 rounded-full ${i === current ? 'bg-white' : 'bg-white/50'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
```

### 5.6 이벤트 그리드

```tsx
// app/events/page.tsx
import { getEvents } from '@/lib/api';

export default async function EventsPage() {
  const { data: events } = await getEvents();

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">이벤트</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((item) => {
          const isActive = item.data.end_date
            ? new Date(item.data.end_date) > new Date()
            : true;

          return (
            <a
              key={item.id}
              href={item.data.target_url || '#'}
              className="block border rounded-xl overflow-hidden hover:shadow-lg transition"
            >
              {item.data.thumbnail && (
                <img
                  src={item.data.thumbnail}
                  alt={item.data.title}
                  className="w-full h-48 object-cover"
                />
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-xs px-2 py-0.5 rounded ${isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {isActive ? '진행중' : '종료'}
                  </span>
                  <span className="text-xs text-gray-500">{item.data.event_type}</span>
                </div>
                <h3 className="font-medium">{item.data.title}</h3>
                {item.data.tags?.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {item.data.tags.map((tag: string) => (
                      <span key={tag} className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
```

---

## 6. 프로젝트 빠른 시작

```bash
# 프로젝트 생성
npx create-next-app@latest web-ok --typescript --tailwind --app

cd web-ok

# 환경변수 설정
echo 'NEXT_PUBLIC_ADMIN_OK_API_KEY=YOUR_API_KEY' > .env.local

# 위 예제 파일 생성 후
npm run dev
```

### 추천 디렉토리 구조

```
web-ok/
├── app/
│   ├── page.tsx              # 홈 (배너 + 공지 + 이벤트)
│   ├── notices/
│   │   ├── page.tsx          # 공지 목록
│   │   └── [id]/page.tsx     # 공지 상세
│   ├── faq/page.tsx          # FAQ
│   ├── events/page.tsx       # 이벤트 목록
│   └── terms/page.tsx        # 약관/정책
├── components/
│   ├── BannerSlider.tsx      # 배너 슬라이더
│   ├── NoticeList.tsx        # 공지 목록
│   └── Footer.tsx            # 푸터 (약관 링크)
├── lib/
│   └── api.ts                # API 클라이언트
└── .env.local                # API Key
```

---

## 7. 주의사항

- **API Key 보안**: Server Component에서 호출하거나 Next.js API Route를 프록시로 사용. 클라이언트 노출 시 allowed_origins 설정 권장
- **HTML 렌더링**: `richtext` 필드는 HTML이므로 `dangerouslySetInnerHTML` 사용. 필요 시 DOMPurify로 sanitize
- **캐싱**: `next: { revalidate: 60 }` 으로 ISR 활용하면 Rate Limit 절약
- **Rate Limit**: 429 응답 시 `Retry-After` 헤더 확인 후 재시도
- **이미지**: 미디어 라이브러리 이미지는 `/api/public/v1/media/{id}/resize?w=800&format=webp` 로 최적화 가능
- **ETag**: 동일 요청 반복 시 `If-None-Match` 헤더로 304 응답 활용하면 트래픽 절약

---

## 8. cURL 테스트

```bash
# 컨텐츠 유형 목록
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/content-types"

# 공지사항 목록 (고정글 우선, 최신순)
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/notice?sort=-is_pinned,-created_at&limit=5"

# FAQ (회원 카테고리만)
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/faq?filter[category]=회원&sort=sort_order"

# 배너 (메인 상단만)
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/banner?filter[position]=메인 상단&sort=sort_order"

# 특정 공지사항 상세
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/notice/75365e13-a1cd-4d2f-9d9d-8d47d5e26c3c"

# 이벤트 목록
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/event?sort=-start_date"

# 약관 (이용약관 최신 버전)
curl -H "X-Api-Key: YOUR_API_KEY" \
  "https://your-admin-ok.example.com/api/public/v1/contents/terms?filter[terms_type]=이용약관&sort=-effective_date&limit=1"
```
