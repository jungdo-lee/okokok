# 컨텐츠 관리 시스템 (CMS) 가이드

## 목차

1. [개요](#1-개요)
2. [핵심 개념: content_type과 content](#2-핵심-개념-content_type과-content)
3. [데이터베이스 구조](#3-데이터베이스-구조)
4. [컨텐츠 유형(content_type) 관리](#4-컨텐츠-유형content_type-관리)
5. [컨텐츠(content) 관리](#5-컨텐츠content-관리)
6. [동적 폼 시스템](#6-동적-폼-시스템)
7. [조회 필터 시스템](#7-조회-필터-시스템)
8. [API 엔드포인트 레퍼런스](#8-api-엔드포인트-레퍼런스)
9. [권한 체계](#9-권한-체계)
10. [사용 예시: 새 컨텐츠 유형 만들기](#10-사용-예시-새-컨텐츠-유형-만들기)
11. [파일 구조](#11-파일-구조)

---

## 1. 개요

이 프로젝트의 CMS는 **코드 없이 다양한 유형의 컨텐츠를 관리**할 수 있는 동적 시스템입니다.

핵심 아이디어는 **"스키마를 먼저 정의하고, 그 스키마에 따라 폼과 테이블이 자동 생성된다"**는 것입니다.

```
┌─────────────────────────────────────────────────────────────┐
│                     관리자가 하는 일                          │
│                                                             │
│  1. 컨텐츠 유형 정의  →  "공지사항에는 제목, 분류, 내용,      │
│                          첨부파일이 필요해"                   │
│                                                             │
│  2. 컨텐츠 입력       →  실제 공지사항 글을 작성/관리          │
│                                                             │
│                     시스템이 자동으로 하는 일                  │
│                                                             │
│  - field_schema에 맞는 입력 폼 자동 생성                     │
│  - search_config에 맞는 필터 UI 자동 생성                    │
│  - 테이블 컬럼 자동 구성                                     │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. 핵심 개념: content_type과 content

### content_type (컨텐츠 유형) — "틀"

컨텐츠의 **구조(스키마)**를 정의하는 테이블입니다. 어떤 필드가 있고, 어떤 타입인지, 필수인지 등을 JSON으로 저장합니다.

| 컬럼 | 설명 | 예시 |
|------|------|------|
| `name` | 유형 이름 | "공지사항" |
| `code` | 고유 코드 (URL에 사용) | "notice" |
| `field_schema` | 필드 구조 정의 (JSONB) | 제목, 분류, 내용 등 |
| `search_config` | 조회 필터 설정 (JSONB) | 제목 검색, 분류 필터 등 |
| `is_active` | 활성 여부 | true/false |

### content (컨텐츠) — "데이터"

실제 입력된 컨텐츠 데이터입니다. 모든 필드 값은 `data` JSONB 컬럼에 저장됩니다.

| 컬럼 | 설명 | 예시 |
|------|------|------|
| `content_type_id` | 소속 유형 (FK) | 공지사항 유형의 UUID |
| `status` | 상태 | draft / published / archived |
| `data` | 실제 필드 값 (JSONB) | `{"title": "점검 안내", "category": "점검", ...}` |

### 관계

```
content_type (1) ────< (N) content
     │                      │
     │  field_schema로       │  data JSONB에
     │  구조를 정의           │  실제 값 저장
     │                      │
     └──────────────────────┘
        ON DELETE CASCADE
```

---

## 3. 데이터베이스 구조

### content_type 테이블

```sql
CREATE TABLE public.content_type (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(100) NOT NULL,          -- 유형 이름
  code          VARCHAR(50) NOT NULL UNIQUE,     -- 고유 코드 (URL용)
  description   TEXT,                            -- 설명
  field_schema  JSONB NOT NULL DEFAULT '[]',     -- 필드 구조 정의
  search_config JSONB NOT NULL DEFAULT '[]',     -- 조회 필터 설정
  is_active     BOOLEAN NOT NULL DEFAULT true,   -- 활성 여부
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now(),       -- 자동 갱신 (트리거)
  created_by    UUID REFERENCES admin(id),
  updated_by    UUID REFERENCES admin(id)
);

-- 인덱스
CREATE INDEX idx_content_type_code ON content_type(code);
CREATE INDEX idx_content_type_is_active ON content_type(is_active);
```

### content 테이블

```sql
CREATE TABLE public.content (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type_id UUID NOT NULL REFERENCES content_type(id) ON DELETE CASCADE,
  status          VARCHAR(20) NOT NULL DEFAULT 'draft'
                  CHECK (status IN ('draft', 'published', 'archived')),
  data            JSONB NOT NULL DEFAULT '{}',   -- 필드 값 저장
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),     -- 자동 갱신 (트리거)
  created_by      UUID REFERENCES admin(id),
  updated_by      UUID REFERENCES admin(id)
);

-- 인덱스
CREATE INDEX idx_content_content_type_id ON content(content_type_id);
CREATE INDEX idx_content_status ON content(status);
CREATE INDEX idx_content_created_at ON content(created_at DESC);
CREATE INDEX idx_content_data ON content USING gin(data);  -- JSONB 전문 검색
```

### 상태(status) 흐름

```
draft(임시저장) ──→ published(게시) ──→ archived(보관)
      ↑                                    │
      └────────────────────────────────────┘
      (상태는 자유롭게 변경 가능)
```

---

## 4. 컨텐츠 유형(content_type) 관리

### 접근 경로

- UI: `/contents/types`
- API: `/api/v1/content-types`
- 권한: **관리자(ADMIN)** 이상

### 관리 기능

| 기능 | 방법 | 설명 |
|------|------|------|
| **조회** | 페이지 접속 | 등록된 모든 컨텐츠 유형을 카드 형태로 표시 |
| **생성** | "유형 추가" 버튼 | 이름, 코드, 필드 스키마, 검색 설정을 입력 |
| **수정** | 카드의 "수정" 버튼 | 이름, 필드 스키마 등 변경 (코드는 수정 불가) |
| **삭제** | 카드의 휴지통 버튼 | 소속 컨텐츠가 있으면 삭제 불가 |

### field_schema 정의 방법

`field_schema`는 이 유형의 컨텐츠가 어떤 필드를 가지는지 정의하는 JSON 배열입니다.

**각 필드의 구조:**

```typescript
interface FieldSchema {
  name: string;       // 필드 키 (영문, data JSONB의 key가 됨)
  label: string;      // 화면에 표시할 이름
  type: FieldType;    // 필드 유형 (아래 참고)
  required?: boolean; // 필수 여부
  options?: string[]; // select/multiselect일 때 선택지
  placeholder?: string; // 입력 힌트
}
```

**지원하는 필드 유형 (FieldType):**

| 타입 | 한국어 | 입력 UI | 저장되는 값 |
|------|--------|---------|------------|
| `text` | 텍스트 | `<input type="text">` | 문자열 |
| `textarea` | 긴 텍스트 | `<textarea>` | 문자열 |
| `richtext` | 리치텍스트 | `<textarea>` (HTML 입력) | HTML 문자열 |
| `number` | 숫자 | `<input type="number">` | 숫자 |
| `date` | 날짜 | `<input type="date">` | "2025-02-10" |
| `datetime` | 날짜시간 | `<input type="datetime-local">` | "2025-02-10T14:30" |
| `boolean` | 예/아니오 | `<Switch>` 토글 | true/false |
| `select` | 선택 | `<Select>` 드롭다운 | 선택된 문자열 |
| `multiselect` | 다중 선택 | 체크박스 태그 UI | 문자열 배열 |
| `image` | 이미지 URL | `<input type="text">` | URL 문자열 |
| `file` | 파일 URL | `<input type="text">` | URL 문자열 |
| `url` | URL | `<input type="url">` | URL 문자열 |

### field_schema 예시 (공지사항)

```json
[
  {"name": "title",       "label": "제목",       "type": "text",     "required": true, "placeholder": "공지 제목을 입력하세요"},
  {"name": "category",    "label": "분류",       "type": "select",   "required": true, "options": ["일반", "긴급", "점검", "이벤트"]},
  {"name": "content",     "label": "내용",       "type": "richtext", "required": true},
  {"name": "is_pinned",   "label": "상단 고정",   "type": "boolean"},
  {"name": "start_date",  "label": "게시 시작일", "type": "date",     "required": true},
  {"name": "end_date",    "label": "게시 종료일", "type": "date"},
  {"name": "attachment",  "label": "첨부파일",    "type": "file",     "placeholder": "파일 URL"}
]
```

위 스키마로 생성되는 입력 폼:

```
┌──────────────────────────────────────┐
│  제목 *          [ 텍스트 입력     ] │
│  분류 *          [ 드롭다운 선택   ] │
│  내용 *          ┌──────────────┐   │
│                  │ 텍스트 에어리어  │   │
│                  └──────────────┘   │
│  상단 고정       [○ 토글 스위치]    │
│  게시 시작일 *   [ 날짜 선택      ] │
│  게시 종료일     [ 날짜 선택      ] │
│  첨부파일        [ URL 입력       ] │
│                                     │
│  상태            [ draft ▼       ] │
│              [ 취소 ]  [ 저장 ]     │
└──────────────────────────────────────┘
```

---

## 5. 컨텐츠(content) 관리

### 접근 경로

- UI: `/contents` (유형 목록) → `/contents/{typeCode}` (해당 유형의 컨텐츠 목록)
- API: `/api/v1/contents`
- 권한: **매니저(MANAGER)** 이상

### 관리 기능

| 기능 | 방법 | 설명 |
|------|------|------|
| **유형 선택** | `/contents` 페이지에서 카드 클릭 | 활성 상태인 유형만 표시 |
| **목록 조회** | `/contents/{typeCode}` | 해당 유형의 컨텐츠를 테이블로 표시 |
| **생성** | "추가" 버튼 | field_schema 기반 동적 폼으로 입력 |
| **수정** | 테이블 행의 연필 아이콘 | 기존 데이터를 불러와 수정 |
| **삭제** | 테이블 행의 휴지통 아이콘 | 확인 다이얼로그 후 삭제 |
| **필터링** | 필터 영역 | 상태, 동적 필터(search_config 기반) |
| **페이지네이션** | 하단 페이지 컨트롤 | 페이지 단위로 조회 |

### 컨텐츠 데이터 저장 구조

모든 필드 값은 `content.data` JSONB 컬럼에 key-value로 저장됩니다:

```json
// content_type의 field_schema가 정의한 필드 키를 key로 사용
{
  "title": "서비스 정기 점검 안내",
  "category": "점검",
  "content": "<p>점검이 진행됩니다...</p>",
  "is_pinned": true,
  "start_date": "2025-02-10",
  "end_date": "2025-02-28",
  "attachment": ""
}
```

### 테이블 표시

컨텐츠 목록 테이블은 `field_schema`의 **처음 4개 필드**를 컬럼으로 자동 표시합니다:

```
┌──────────────────┬──────┬────────┬────────┬──────┬──────┬──────────┬────┐
│ 제목             │ 분류  │ 내용    │ 상단고정 │ 상태  │ 작성자│ 작성일    │ 관리│
├──────────────────┼──────┼────────┼────────┼──────┼──────┼──────────┼────┤
│ 서비스 점검 안내   │ 점검  │ <p>... │ 예      │ 게시  │ admin│ 2025-02  │ ✏️🗑│
│ 개인정보 변경 안내 │ 일반  │ <p>... │ 아니오  │ 게시  │ admin│ 2025-02  │ ✏️🗑│
└──────────────────┴──────┴────────┴────────┴──────┴──────┴──────────┴────┘
                   ↑ field_schema 첫 4개         ↑ 고정 컬럼들
```

---

## 6. 동적 폼 시스템

### 동작 원리

```
content_type.field_schema
        │
        ▼
  DynamicContentForm 컴포넌트
        │
        ▼
  field.type에 따라 렌더링:
  ┌─────────────┬────────────────────────────┐
  │ text/url    │ <Input type="text">        │
  │ textarea    │ <textarea>                 │
  │ richtext    │ <textarea> (HTML)          │
  │ number      │ <Input type="number">      │
  │ date        │ <Input type="date">        │
  │ datetime    │ <Input type="datetime-local">│
  │ boolean     │ <Switch> 토글              │
  │ select      │ <Select> 드롭다운          │
  │ multiselect │ 체크박스 태그 UI           │
  │ image/file  │ <Input type="text"> (URL)  │
  └─────────────┴────────────────────────────┘
        │
        ▼
  사용자 입력 → formData (Record<string, unknown>)
        │
        ▼
  POST/PUT /api/v1/contents
  body: { content_type_id, data: formData, status }
        │
        ▼
  content.data JSONB에 저장
```

### 유효성 검사

- `field.required === true`인 필드는 빈 값일 때 에러 표시
- 에러 메시지: `"{label}을(를) 입력해주세요."`

### 기본값

| 필드 타입 | 기본값 |
|-----------|--------|
| boolean | `false` |
| number | `""` (빈 문자열) |
| multiselect | `[]` (빈 배열) |
| 나머지 | `""` (빈 문자열) |

---

## 7. 조회 필터 시스템

### search_config 정의 방법

`search_config`는 컨텐츠 목록 페이지에 표시할 필터 UI를 정의합니다.

```typescript
interface SearchConfig {
  field: string;          // 대상 필드 (field_schema의 name과 매칭)
  label: string;          // 필터 라벨
  type: SearchFilterType; // 필터 유형
}
```

**지원하는 필터 유형:**

| 타입 | UI | 동작 |
|------|------|------|
| `text` | 텍스트 입력 | data[field] 문자열에서 입력값을 포함하는지 검색 (대소문자 무시) |
| `select` | 드롭다운 | field_schema에서 options를 가져와 선택 필터 생성 |
| `dateRange` | 시작일 ~ 종료일 | `{field}_from`, `{field}_to`로 범위 필터 |
| `boolean` | 예/아니오 드롭다운 | true/false 필터 |

### search_config 예시 (공지사항)

```json
[
  {"field": "title",     "label": "제목 검색",  "type": "text"},
  {"field": "category",  "label": "분류",       "type": "select"},
  {"field": "is_pinned", "label": "상단 고정",  "type": "boolean"},
  {"field": "start_date","label": "게시일",     "type": "dateRange"}
]
```

생성되는 필터 UI:

```
┌─────────────────────────────────────────────────────────────────────┐
│ [전체 상태 ▼] [제목 검색 입력...] [분류 ▼] [상단고정 ▼] [날짜~날짜] │
└─────────────────────────────────────────────────────────────────────┘
  ↑ 고정 필터     ↑ search_config에서 자동 생성된 필터들
```

### 필터링 방식

- **status 필터**: 서버 사이드 (API 쿼리 파라미터)
- **동적 필터 (search_config 기반)**: 클라이언트 사이드 (JSONB data 필드를 JS로 필터링)

---

## 8. API 엔드포인트 레퍼런스

### 컨텐츠 유형 API

#### `GET /api/v1/content-types`

모든 컨텐츠 유형 목록을 조회합니다.

- **권한**: 인증된 사용자
- **응답**: `{ success: true, data: ContentType[] }`

#### `POST /api/v1/content-types`

새 컨텐츠 유형을 생성합니다.

- **권한**: ADMIN 이상
- **요청 body**:
  ```json
  {
    "name": "공지사항",
    "code": "notice",
    "description": "사이트 공지사항을 관리합니다.",
    "field_schema": [ ... ],
    "search_config": [ ... ],
    "is_active": true
  }
  ```
- **검증**: name 필수, code 필수(중복 불가), field_schema 1개 이상
- **응답**: `{ success: true, data: ContentType }`

#### `GET /api/v1/content-types/{id}`

특정 컨텐츠 유형의 상세 정보를 조회합니다.

- **권한**: 인증된 사용자
- **응답**: `{ success: true, data: ContentType }`

#### `PUT /api/v1/content-types/{id}`

컨텐츠 유형을 수정합니다.

- **권한**: ADMIN 이상
- **요청 body**: 변경할 필드만 포함 (부분 업데이트)
  ```json
  {
    "name": "공지사항 (수정)",
    "field_schema": [ ... ],
    "is_active": false
  }
  ```
- **검증**: code 변경 시 중복 확인
- **활동 로그**: 변경 전/후 스냅샷 기록

#### `DELETE /api/v1/content-types/{id}`

컨텐츠 유형을 삭제합니다.

- **권한**: ADMIN 이상
- **제약**: 해당 유형에 속한 컨텐츠가 있으면 삭제 불가
  - 에러: `"이 유형에 N개의 컨텐츠가 있습니다. 컨텐츠를 먼저 삭제해주세요."`

---

### 컨텐츠 API

#### `GET /api/v1/contents`

컨텐츠 목록을 페이지네이션과 함께 조회합니다.

- **권한**: 인증된 사용자
- **쿼리 파라미터**:
  | 파라미터 | 타입 | 설명 |
  |---------|------|------|
  | `page` | number | 페이지 번호 (기본: 1) |
  | `limit` | number | 페이지당 개수 (기본: 20) |
  | `content_type_id` | UUID | 컨텐츠 유형 ID로 필터 |
  | `status` | string | 상태 필터 (draft/published/archived) |
  | `search` | string | data JSONB 전문 검색 |
- **응답**:
  ```json
  {
    "success": true,
    "data": {
      "data": [ ... ],
      "total": 15,
      "page": 1,
      "limit": 20,
      "total_pages": 1
    }
  }
  ```

#### `POST /api/v1/contents`

새 컨텐츠를 생성합니다.

- **권한**: MANAGER 이상
- **요청 body**:
  ```json
  {
    "content_type_id": "00000000-0000-0000-0000-000000000101",
    "status": "draft",
    "data": {
      "title": "새 공지사항",
      "category": "일반",
      "content": "<p>내용입니다.</p>",
      "is_pinned": false,
      "start_date": "2025-02-10"
    }
  }
  ```
- **검증**: content_type_id 필수(존재 확인), data 필수

#### `GET /api/v1/contents/{id}`

특정 컨텐츠의 상세 정보를 조회합니다.

- **권한**: 인증된 사용자
- **응답**: content + creator 정보 포함

#### `PUT /api/v1/contents/{id}`

컨텐츠를 수정합니다.

- **권한**: MANAGER 이상
- **요청 body**:
  ```json
  {
    "status": "published",
    "data": { "title": "수정된 제목", ... }
  }
  ```
- **활동 로그**: 변경 전/후 data, status 스냅샷 기록

#### `DELETE /api/v1/contents/{id}`

컨텐츠를 삭제합니다.

- **권한**: MANAGER 이상
- **활동 로그**: 삭제 전 스냅샷 기록

---

## 9. 권한 체계

| 역할 | 컨텐츠 유형 관리 | 컨텐츠 관리 | 비고 |
|------|:---:|:---:|------|
| **최고관리자** (SUPERADMIN, level 100) | O | O | 모든 권한 |
| **관리자** (ADMIN, level 50) | O | O | 유형 생성/수정/삭제 가능 |
| **매니저** (MANAGER, level 30) | X | O | 컨텐츠 CRUD만 가능 |
| **뷰어** (VIEWER, level 10) | X | X | 읽기 전용 |

**권한 판별 함수:**

```typescript
// src/lib/permissions.ts
canManageContentTypes(role) → ADMIN(50) 이상만 true
canManageContents(role)     → MANAGER(30) 이상만 true
```

**UI 권한 적용:**
- `/contents/types` 페이지: `canManageContentTypes` false면 `/` 으로 리다이렉트
- `/contents/{typeCode}` 페이지: "추가", "수정", "삭제" 버튼은 `canManageContents` true일 때만 표시

---

## 10. 사용 예시: 새 컨텐츠 유형 만들기

### Step 1: 컨텐츠 유형 생성

관리자 권한으로 `/contents/types` 접속 → "유형 추가" 클릭

**"상품 리뷰" 유형 예시:**

| 항목 | 값 |
|------|------|
| 유형 이름 | 상품 리뷰 |
| 유형 코드 | product-review |
| 설명 | 상품 사용 후기를 관리합니다 |
| 활성 상태 | ON |

**필드 스키마 설정:**

| 필드 키 | 표시 이름 | 유형 | 필수 | 옵션 |
|---------|----------|------|:---:|------|
| `product_name` | 상품명 | text | O | - |
| `rating` | 별점 | number | O | - |
| `review_text` | 리뷰 내용 | textarea | O | - |
| `reviewer_name` | 작성자명 | text | O | - |
| `is_best` | 베스트 리뷰 | boolean | - | - |
| `tags` | 태그 | multiselect | - | 가성비,디자인,품질,배송 |

**조회 필터 설정:**

| 대상 필드 | 필터 라벨 | 필터 유형 |
|----------|----------|----------|
| product_name | 상품명 검색 | text |
| is_best | 베스트 | boolean |

### Step 2: 컨텐츠 입력

`/contents` 접속 → "상품 리뷰" 카드 클릭 → "추가" 버튼

시스템이 위 필드 스키마에 따라 자동 생성한 폼에 값을 입력:

```json
{
  "product_name": "무선 이어폰 X100",
  "rating": 5,
  "review_text": "음질이 정말 좋고 배터리도 오래 갑니다.",
  "reviewer_name": "홍길동",
  "is_best": true,
  "tags": ["가성비", "품질"]
}
```

상태를 "게시"로 선택 후 저장.

### Step 3: 컨텐츠 조회

`/contents/product-review` 페이지에서:

```
┌────────────┬────┬────────────────┬────────┬──────┬──────┬──────────┬────┐
│ 상품명      │ 별점│ 리뷰 내용       │ 작성자명│ 상태  │ 작성자│ 작성일    │ 관리│
├────────────┼────┼────────────────┼────────┼──────┼──────┼──────────┼────┤
│ 무선 이어폰 │ 5  │ 음질이 정말 좋고 │ 홍길동  │ 게시  │ admin│ 2025-02  │ ✏️🗑│
└────────────┴────┴────────────────┴────────┴──────┴──────┴──────────┴────┘

필터: [상품명 검색...] [베스트 ▼]
```

---

## 11. 파일 구조

```
src/
├── types/content.ts                        # 타입 정의 (FieldSchema, ContentType, Content 등)
│
├── constants/index.ts                      # 라우트, API 경로, 상태 라벨, 필드 유형 라벨
│   ├── ROUTES.CONTENTS = '/contents'
│   ├── ROUTES.CONTENT_TYPES = '/contents/types'
│   ├── API.CONTENT_TYPES = '/api/v1/content-types'
│   ├── API.CONTENTS = '/api/v1/contents'
│   ├── CONTENT_STATUS_LABELS             # { draft: '임시저장', published: '게시', archived: '보관' }
│   └── FIELD_TYPE_LABELS                 # { text: '텍스트', number: '숫자', ... }
│
├── lib/permissions.ts                      # 권한 판별 함수
│   ├── canManageContentTypes(role)         # ADMIN(50) 이상
│   └── canManageContents(role)             # MANAGER(30) 이상
│
├── hooks/usePermission.ts                  # React 훅 (canManageContentTypes, canManageContents)
│
├── app/api/v1/
│   ├── content-types/
│   │   ├── route.ts                       # GET (목록), POST (생성)
│   │   └── [id]/route.ts                  # GET, PUT, DELETE (개별)
│   └── contents/
│       ├── route.ts                       # GET (목록+페이지네이션), POST (생성)
│       └── [id]/route.ts                  # GET, PUT, DELETE (개별)
│
├── app/(dashboard)/contents/
│   ├── page.tsx                           # 컨텐츠 유형 선택 페이지 (카드 목록)
│   ├── types/page.tsx                     # 컨텐츠 유형 관리 (CRUD)
│   └── [typeCode]/page.tsx                # 컨텐츠 목록/관리 (동적 폼, 필터, 페이지네이션)
│
└── components/content/
    ├── ContentTypeFormDialog.tsx           # 컨텐츠 유형 생성/수정 다이얼로그
    ├── SchemaFieldEditor.tsx              # 필드 스키마 편집기 + 검색 설정 편집기
    ├── DynamicContentForm.tsx             # field_schema 기반 동적 컨텐츠 입력 폼
    └── DynamicSearchFilters.tsx           # search_config 기반 동적 필터 UI

supabase/migrations/
├── 009_create_content_type_table.sql      # content_type 테이블 생성
├── 010_create_content_table.sql           # content 테이블 생성
└── 012_seed_sample_content.sql            # 샘플 데이터 (공지사항, 이벤트, FAQ)
```

---

## 부록: 시드 데이터 (기본 제공 컨텐츠 유형)

| 유형 | 코드 | 필드 | 설명 |
|------|------|------|------|
| **공지사항** | `notice` | 제목, 분류(4종), 내용, 상단고정, 게시시작일, 종료일, 첨부파일 | 사이트 공지사항 관리 |
| **이벤트** | `event` | 이벤트명, 설명, 유형(5종), 썸네일, 시작/종료일시, 랜딩URL, 최대참여자, 태그(5종) | 프로모션/이벤트 관리 |
| **FAQ** | `faq` | 질문, 답변, 분류(5종), 정렬순서 | 자주 묻는 질문 관리 |

각 유형에는 3~5개의 샘플 컨텐츠가 다양한 상태(draft, published, archived)로 시드되어 있습니다.
