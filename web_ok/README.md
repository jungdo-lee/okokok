# Web OK

Admin OK CMS의 Public API를 활용한 Next.js 15 웹 서비스 템플릿입니다.

## Tech Stack

- **Next.js 15** — App Router, React Server Components, ISR
- **TypeScript 5**
- **Tailwind CSS v4** — CSS Variables 기반 라이트/다크 모드
- **isomorphic-dompurify** — XSS 방어

## 주요 기능

| 페이지 | 경로 | 설명 |
|--------|------|------|
| 홈 | `/` | 배너 슬라이더 + 최신 공지사항 + 이벤트 카드 + 팝업 |
| 공지사항 | `/notices` | 목록 (페이지네이션, 카테고리 필터, 고정글) |
| 공지 상세 | `/notices/[id]` | HTML 본문, 첨부파일, Open Graph 메타데이터 |
| FAQ | `/faq` | 카테고리별 아코디언, 클라이언트 검색 |
| 이벤트 | `/events` | 반응형 그리드, 상태 뱃지, 페이지네이션 |
| 약관/정책 | `/terms` | 유형별 탭 UI, 버전/시행일 표시 |

### 공통

- 라이트/다크 모드 (시스템 설정 감지 + localStorage 저장)
- 모바일 반응형 (햄버거 메뉴, 터치 스와이프)
- 팝업 매니저 ("오늘 하루 안 보기" localStorage)
- HTML 콘텐츠 DOMPurify sanitize
- ISR 60초 캐시로 Rate Limit 절약
- 스켈레톤 로딩 UI, 에러/404 페이지

## 시작하기

### 1. 환경변수 설정

```bash
cp .env.example .env.local
```

`.env.local` 파일에 API 키를 설정합니다:

```env
NEXT_PUBLIC_ADMIN_OK_API_KEY=your_api_key_here
NEXT_PUBLIC_SITE_NAME=Web OK
```

### 2. 의존성 설치 및 실행

```bash
npm install
npm run dev
```

[http://localhost:3000](http://localhost:3000)에서 확인합니다.

### 3. 프로덕션 빌드

```bash
npm run build
npm start
```

## 프로젝트 구조

```
app/
├── layout.tsx              # 루트 레이아웃 (Pretendard, Header, Footer)
├── page.tsx                # 홈
├── loading.tsx             # 스켈레톤 로딩
├── error.tsx               # 에러 바운더리
├── not-found.tsx           # 404
├── notices/                # 공지사항
├── faq/                    # FAQ
├── events/                 # 이벤트
└── terms/                  # 약관/정책

components/
├── banner/BannerSlider.tsx # 배너 슬라이더
├── layout/                 # Header, MobileNav, Footer
├── popup/PopupManager.tsx  # 팝업 매니저
└── ui/                     # Badge, Pagination, SafeHTML, ThemeToggle

lib/
├── types.ts                # API 타입 정의
├── api.ts                  # API 클라이언트 (ISR)
└── utils.ts                # 유틸리티 함수
```

## API

Admin OK Public API를 사용합니다. 자세한 내용은 [WEB_OK_GUIDE.md](./WEB_OK_GUIDE.md)를 참조하세요.

| 콘텐츠 | 엔드포인트 |
|---------|-----------|
| 공지사항 | `GET /contents/notice` |
| FAQ | `GET /contents/faq` |
| 배너 | `GET /contents/banner` |
| 이벤트 | `GET /contents/event` |
| 약관 | `GET /contents/terms` |
| 팝업 | `GET /contents/popup` |

## 배포

Vercel에 배포할 경우 환경변수만 설정하면 바로 동작합니다:

```bash
vercel --prod
```

## License

MIT
