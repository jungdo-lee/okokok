# Admin OK - 관리자 대시보드

Next.js 14 + Supabase 기반의 범용 관리자 대시보드 애플리케이션입니다.

## 주요 기능

### 1. 관리자 관리
- 관리자 계정 CRUD (생성, 조회, 수정, 삭제)
- 역할 기반 접근 제어 (SUPERADMIN > ADMIN > MANAGER > VIEWER)
- 계정 상태 관리 (활성/비활성/잠금/승인대기/거절)
- 로그인 이력 조회
- **자가 가입 신청** - 외부 사용자가 직접 관리자 계정 가입 신청
- **가입 승인/거절** - SUPERADMIN이 가입 신청 검토 후 역할 지정 및 승인

### 2. 메뉴 관리
- DB 기반 동적 메뉴 구조 (트리 형태, parent_id)
- @dnd-kit 드래그앤드롭으로 메뉴 순서/계층 변경
- 역할별 메뉴 접근 권한 매트릭스 관리
- Sidebar 동적 렌더링 (Lucide 아이콘 매핑)

### 3. 컨텐츠 관리 (CMS)
- 코드 변경 없이 컨텐츠 유형을 동적으로 정의
- JSONB 기반 유연한 필드 스키마 (12가지 필드 타입 지원)
- 필드 스키마 기반 자동 폼 생성
- 검색 설정 기반 자동 필터 생성
- TipTap 리치텍스트 에디터

### 4. 컨텐츠 승인 워크플로우
- 5단계 상태 관리: `임시저장` → `검토 요청` → `승인됨` → `게시됨` → `보관됨`
- MANAGER+ 역할이 검토 요청, SUPERADMIN이 승인/반려
- SUPERADMIN 직접 발행 옵션
- 반려 사유 기록 및 반려 배너 표시
- 승인 이력 타임라인 (요청/승인/반려/취소/발행)

### 5. 컨텐츠 버전 관리 & 예약 발행
- 컨텐츠 수정 시 자동 버전 스냅샷 생성
- 버전 비교 및 복원
- 예약 발행/비발행 (PUBLISH, UNPUBLISH, BOTH)
- Cron 기반 자동 예약 실행
- 승인된 컨텐츠만 예약 발행 가능

### 6. 다국어 지원
- 컨텐츠별 다국어 번역 관리
- 번역 상태 추적 (임시/완료/업데이트 필요)
- Public API에서 locale 기반 자동 번역 병합

### 7. 미디어 라이브러리
- Supabase Storage 기반 파일 업로드
- 폴더 관리 (생성, 이동, 삭제)
- 이미지 썸네일 자동 생성
- 미디어 참조 추적
- 컨텐츠 폼 내 미디어 피커 통합

### 8. 대시보드
- KPI 요약 카드 (관리자, 메뉴, 컨텐츠, 유형 등)
- SUPERADMIN 전용: 승인 대기, 가입 대기 카드
- 활동 히트맵, 보안 알림

### 9. 인증/보안
- JWT 기반 인증 (access token + refresh token)
- httpOnly 쿠키 저장
- 미들웨어에서 자동 토큰 갱신
- 관리자 활동 로그 기록
- 5회 로그인 실패 시 계정 잠금
- 가입 신청 시간당 요청 제한 (Rate Limiting)

### 10. 시스템 설정
- DB 기반 동적 시스템 설정 (system_config)
- 카테고리별 설정 관리 (인증, 컨텐츠, 미디어 등)
- 승인 필수 여부, 자가 가입 허용 여부 등 설정 가능

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | Next.js 14 (App Router) |
| 언어 | TypeScript |
| DB/BaaS | Supabase (PostgreSQL) |
| 인증 | jose (JWT), bcryptjs |
| 상태관리 | Zustand |
| UI | shadcn/ui, Radix UI, Tailwind CSS |
| 에디터 | TipTap v3 (리치텍스트) |
| DnD | @dnd-kit |
| 폼 | react-hook-form, zod |
| 기타 | date-fns, lucide-react, sonner |

## 프로젝트 구조

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/                # 로그인 페이지
│   │   └── register/             # 자가 가입 신청 페이지
│   ├── (dashboard)/              # 대시보드 레이아웃
│   │   ├── page.tsx              # 메인 대시보드
│   │   ├── admin/                # 관리자 관리
│   │   ├── admin-registrations/  # 가입 신청 관리 (SUPERADMIN)
│   │   ├── approvals/            # 승인 대기 관리 (SUPERADMIN)
│   │   ├── contents/             # 컨텐츠 관리
│   │   │   ├── types/            # 컨텐츠 유형 관리
│   │   │   └── [typeCode]/       # 동적 컨텐츠 목록
│   │   ├── logs/login/           # 로그인 이력
│   │   ├── media/                # 미디어 라이브러리
│   │   ├── menus/                # 메뉴 관리
│   │   │   └── permissions/      # 권한 관리
│   │   └── schedules/            # 예약 관리
│   └── api/
│       ├── cron/                 # Cron 작업 (예약 발행 실행)
│       ├── public/               # Public API (가입, 중복체크, 컨텐츠 조회)
│       └── v1/                   # Authenticated API
│           ├── auth/             # 인증 (login, logout, me, refresh)
│           ├── admins/           # 관리자 CRUD
│           ├── approvals/        # 승인 대기 목록, 건수
│           ├── content-types/    # 컨텐츠 유형 CRUD
│           ├── contents/         # 컨텐츠 CRUD + 승인/반려/발행/예약/버전/번역
│           ├── dashboard/        # 대시보드 요약 데이터
│           ├── logs/             # 로그 조회
│           ├── media/            # 미디어 파일/폴더 관리
│           ├── menus/            # 메뉴 CRUD, tree, my, permissions, reorder
│           ├── registrations/    # 가입 신청 관리 (목록/상세/승인/거절)
│           └── system-config/    # 시스템 설정
├── components/
│   ├── admin/                    # 관리자 폼, 가입 승인 다이얼로그
│   ├── common/                   # 공통 (ConfirmDialog, ReasonDialog)
│   ├── content/                  # CMS 컴포넌트 (폼, 승인, 타임라인, 배너)
│   ├── dashboard/                # 대시보드 요약 카드
│   ├── dynamic-form/             # 동적 폼 (RichTextField 등)
│   ├── layout/                   # 레이아웃 (Sidebar, Breadcrumb)
│   ├── media/                    # 미디어 라이브러리 컴포넌트
│   ├── menu/                     # 메뉴 관리 컴포넌트
│   └── ui/                       # shadcn/ui 기본 컴포넌트
├── constants/                    # 상수 정의
├── hooks/                        # 커스텀 훅 (usePermission 등)
├── lib/                          # 유틸리티 (Supabase, 인증, 권한, 감사로그)
├── stores/                       # Zustand 스토어
└── types/                        # TypeScript 타입 정의

supabase/migrations/              # DB 마이그레이션 SQL (001~026)
```

## 시작하기

### 사전 요구사항

- Node.js 18+
- pnpm
- Supabase 프로젝트

### 환경 변수 설정

`.env.local` 파일을 생성하고 아래 값을 입력합니다:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
JWT_SECRET=your-jwt-secret
JWT_REFRESH_SECRET=your-jwt-refresh-secret
CRON_SECRET=your-cron-secret
```

### DB 마이그레이션

Supabase SQL Editor에서 `supabase/migrations/` 디렉토리의 SQL 파일을 순서대로 실행합니다:

```
001_create_role_table.sql              # 역할 테이블 + 기본 역할 시드
002_create_admin_table.sql             # 관리자 테이블
003_create_admin_login_log_table.sql   # 로그인 로그
004_create_admin_activity_log_table.sql # 활동 로그
005_seed_super_admin.sql               # 초기 관리자 계정
006_create_menu_table.sql              # 메뉴 테이블
007_create_role_menu_table.sql         # 역할-메뉴 매핑
008_seed_default_menus.sql             # 기본 메뉴 시드
009_create_content_type_table.sql      # 컨텐츠 유형 테이블
010_create_content_table.sql           # 컨텐츠 테이블
011_seed_content_menus.sql             # 컨텐츠 관리 메뉴 시드
012_seed_sample_content.sql            # 샘플 컨텐츠 (공지사항, 이벤트, FAQ)
013_add_published_at.sql               # published_at 컬럼 추가
014_add_admin_status_check.sql         # 관리자 상태 제약조건
015_create_roles_table.sql             # 역할 관리 테이블
016_create_media_tables.sql            # 미디어 파일/폴더 테이블
017_seed_media_defaults.sql            # 미디어 기본 폴더 시드
018_create_content_version_table.sql   # 컨텐츠 버전 테이블
019_create_content_schedule_table.sql  # 컨텐츠 예약 테이블
020_create_content_locale_table.sql    # 다국어 번역 테이블
021_create_system_config_table.sql     # 시스템 설정 테이블
022_seed_system_config.sql             # 시스템 설정 시드 데이터
023_content_approval.sql               # 컨텐츠 승인 워크플로우 (상태 확장, 승인 이력)
024_admin_registration.sql             # 관리자 자가 가입 (상태 확장, 가입 로그)
025_seed_approval_menus_and_config.sql # 승인/가입 메뉴 및 설정 시드
026_seed_additional_content_types.sql  # 추가 컨텐츠 유형 (배너, 팝업, 약관)
```

### 설치 및 실행

```bash
pnpm install
pnpm dev
```

http://localhost:3000 에서 접속합니다.

### 기본 로그인 정보

| 항목 | 값 |
|------|------|
| 아이디 | `admin` |
| 비밀번호 | 시드 SQL에 직접 넣은 bcrypt 해시의 원문 |

## 역할별 권한

| 기능 | SUPERADMIN | ADMIN | MANAGER | VIEWER |
|------|:---:|:---:|:---:|:---:|
| 대시보드 | O | O | O | O |
| 관리자 관리 | O | O | - | - |
| 메뉴 관리 | O | O | - | - |
| 역할별 권한 관리 | O | - | - | - |
| 컨텐츠 유형 관리 | O | O | - | - |
| 컨텐츠 관리 | O | O | O | - |
| 컨텐츠 조회 | O | O | O | O |
| 컨텐츠 승인/반려 | O | - | - | - |
| 검토 요청 | O | O | O | - |
| 가입 신청 승인/거절 | O | - | - | - |
| 미디어 라이브러리 | O | O | O | - |
| 예약 발행 관리 | O | O | O | - |
| 시스템 설정 | O | - | - | - |

## 컨텐츠 승인 워크플로우

```
                      ┌─── 반려 (사유 기록) ───┐
                      │                        ▼
  [임시저장] ──검토 요청──▶ [검토 대기] ──승인──▶ [승인됨] ──발행──▶ [게시됨] ──보관──▶ [보관됨]
     ▲                        │                    │
     └───── 요청 철회 ─────────┘                    └── 예약 발행 가능

  ※ SUPERADMIN: 임시저장에서 직접 발행 가능 (승인 바이패스)
```

## 샘플 컨텐츠 유형

| 유형 | 코드 | 주요 필드 | 샘플 수 |
|------|------|-----------|---------|
| 공지사항 | `notice` | 제목, 분류, 내용(리치텍스트), 상단고정, 게시일, 첨부파일 | 5건 |
| 이벤트 | `event` | 이벤트명, 설명, 유형, 썸네일, 기간, URL, 참여자수, 태그 | 4건 |
| FAQ | `faq` | 질문, 답변(리치텍스트), 분류, 정렬순서 | 6건 |
| 배너 | `banner` | 배너명, 배치위치, 데스크탑/모바일 이미지, 링크, 게시일, 정렬순서 | 4건 |
| 팝업 | `popup` | 팝업명, 유형, 내용(리치텍스트), 이미지, 위치, 크기, 오늘하루닫기, 표시페이지 | 3건 |
| 약관/정책 | `terms` | 약관명, 유형, 버전, 내용(리치텍스트), 시행일, 필수동의, 변경사항 요약 | 4건 |

## CMS 지원 필드 타입

| 필드 타입 | 설명 | 폼 컴포넌트 |
|-----------|------|-------------|
| `text` | 짧은 텍스트 | Input |
| `textarea` | 긴 텍스트 | Textarea |
| `richtext` | 리치 텍스트 (HTML) | TipTap Editor |
| `number` | 숫자 | Input[number] |
| `date` | 날짜 | Input[date] |
| `datetime` | 날짜시간 | Input[datetime-local] |
| `boolean` | 예/아니오 | Switch |
| `select` | 단일 선택 | Select |
| `multiselect` | 다중 선택 | Chip Toggle |
| `image` | 이미지 | 미디어 피커 / Input |
| `file` | 파일 | 미디어 피커 / Input |
| `url` | URL | Input[url] |

## Public API

인증 없이 접근 가능한 공개 API:

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `/api/public/v1/contents/[typeCode]` | 게시된 컨텐츠 목록 (locale 지원) |
| POST | `/api/public/register` | 관리자 가입 신청 |
| GET | `/api/public/check-login-id?login_id=xxx` | 아이디 중복 확인 |
| GET | `/api/public/check-email?email=xxx` | 이메일 중복 확인 |

## 개발 명령어

```bash
pnpm dev        # 개발 서버 실행
pnpm build      # 프로덕션 빌드
pnpm start      # 프로덕션 서버 실행
pnpm lint       # ESLint 검사
```
