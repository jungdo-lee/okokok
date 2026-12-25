# App OK

admin_ok 백엔드와 연동되는 모바일 클라이언트 앱.
Expo SDK 54 + React Native 0.81 기반.

## 기술 스택

- **Framework**: Expo SDK 54, React Native 0.81
- **Routing**: expo-router (파일 기반 라우팅)
- **상태 관리**: Zustand, TanStack React Query
- **푸시 알림**: FCM / APNS (expo-notifications, expo-device)
- **Language**: TypeScript 5.9

## 프로젝트 구조

```
app_ok/
├── app/                    # 라우트 (expo-router)
│   ├── (tabs)/             # 탭 네비게이션
│   │   ├── index.tsx       # 홈 (배너, 공지, 이벤트)
│   │   ├── notices.tsx     # 공지사항 목록
│   │   ├── events.tsx      # 이벤트 목록
│   │   ├── support.tsx     # 고객센터
│   │   └── storage.tsx     # 보관함 (북마크)
│   ├── notice/[id].tsx     # 공지사항 상세
│   ├── settings.tsx        # 알림 설정
│   └── terms.tsx           # 약관 및 정책
├── src/
│   ├── api/adminOk.ts      # API 클라이언트
│   ├── components/         # 공통 컴포넌트
│   ├── hooks/              # 커스텀 훅
│   ├── lib/notifications.ts # FCM 토큰 등록/권한 요청
│   ├── store/              # Zustand 스토어
│   └── types/              # TypeScript 타입 정의
├── app.json                # Expo 설정
├── google-services.json    # Firebase 설정 (Android)
└── package.json
```

## 시작하기

### 사전 요구사항

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- iOS: Xcode (시뮬레이터 또는 실기기)
- Android: Android Studio 또는 실기기

### 설치

```bash
npm install
```

### 환경변수

`.env` 파일 생성:

```
EXPO_PUBLIC_API_BASE_URL=https://your-admin-ok-domain.com/api/public/v1
EXPO_PUBLIC_API_KEY=your_api_key
```

### Firebase 설정 (푸시 알림)

1. [Firebase Console](https://console.firebase.google.com)에서 프로젝트 생성
2. Android 앱 등록 (`com.appok.mobile`) → `google-services.json` 다운로드 후 프로젝트 루트에 배치
3. iOS 앱 등록 → APNs 인증 키 업로드

### 실행

```bash
# 개발 서버
npm start

# iOS
npm run ios

# Android
npm run android
```

## 주요 기능

| 기능 | 설명 |
|------|------|
| 홈 | 배너 캐러셀, 최신 공지/이벤트 |
| 공지사항 | 목록/상세, 읽음 처리, 북마크 |
| 이벤트 | 이벤트 목록/상세 |
| 고객센터 | FAQ |
| 보관함 | 북마크한 콘텐츠, 최근 본 콘텐츠 |
| 알림 설정 | 마스터 토글 + 콘텐츠 유형별 푸시 on/off |
| 푸시 알림 | FCM(Android) / APNS(iOS) 네이티브 토큰 기반 |

## 푸시 알림 흐름

1. 사용자가 알림 설정에서 마스터 토글 ON
2. `expo-notifications`로 권한 요청 + 네이티브 디바이스 토큰 획득
3. `PUT /subscribers/me/tokens`로 서버에 토큰 등록 (`token_type: FCM | APNS`)
4. 서버에서 `firebase-admin` SDK로 FCM 직접 발송

## API 연동

`src/api/adminOk.ts`의 `AdminOkAPI` 클래스가 admin_ok 백엔드 Public API와 통신합니다.

- 콘텐츠 조회: `GET /contents/{type}`
- 구독자 등록: `POST /subscribers/register`
- 토큰 등록/해제: `PUT/DELETE /subscribers/me/tokens`
- 환경설정: `GET/PUT /subscribers/me/preferences`
- 콘텐츠 상태: 조회/읽음/북마크
