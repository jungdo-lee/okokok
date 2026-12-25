import { AdminStatus, ActivityAction, RoleName } from '@/types';

export const AUTH = {
  ACCESS_TOKEN_COOKIE: 'access_token',
  REFRESH_TOKEN_COOKIE: 'refresh_token',
  ACCESS_TOKEN_EXPIRY: '15m',
  REFRESH_TOKEN_EXPIRY: '7d',
  ACCESS_TOKEN_MAX_AGE: 15 * 60,
  REFRESH_TOKEN_MAX_AGE: 7 * 24 * 60 * 60,
  MAX_FAILED_ATTEMPTS: 5,
  BCRYPT_ROUNDS: 10,
} as const;

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const ROUTES = {
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/',
  ADMIN_LIST: '/admin',
  LOGIN_LOGS: '/logs/login',
  ACTIVITY_LOGS: '/logs/activity',
  MENU_LIST: '/menus',
  MENU_PERMISSIONS: '/menus/permissions',
  CONTENTS: '/contents',
  CONTENT_TYPES: '/contents/types',
  MEDIA: '/media',
  SETTINGS: '/settings',
  SCHEDULES: '/schedules',
  SCHEDULER: '/scheduler',
  NOTIFICATIONS: '/notifications',
  TRASH: '/trash',
  ROLE_LIST: '/role',
  APPROVALS: '/approvals',
  ADMIN_REGISTRATIONS: '/admin-registrations',
  API_KEYS: '/api-keys',
  API_DOCS: '/api-docs',
  API_PLAYGROUND: '/api-playground',
  APP_PREVIEW: '/app-preview',
} as const;

export const PUBLIC_ROUTES = ['/login', '/register'] as const;

export const API = {
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    LOGOUT: '/api/v1/auth/logout',
    ME: '/api/v1/auth/me',
  },
  ADMINS: '/api/v1/admins',
  LOGS: {
    LOGIN: '/api/v1/logs/login',
    ACTIVITY: '/api/v1/logs/activity',
  },
  MENUS: '/api/v1/menus',
  MENU_TREE: '/api/v1/menus/tree',
  MENU_MY: '/api/v1/menus/my',
  MENU_PERMISSIONS: '/api/v1/menus/permissions',
  MENU_REORDER: '/api/v1/menus/reorder',
  ROLES: '/api/v1/roles',
  CONTENT_TYPES: '/api/v1/content-types',
  CONTENTS: '/api/v1/contents',
  DASHBOARD: {
    SUMMARY: '/api/v1/dashboard/summary',
    CONTENT_STATS: '/api/v1/dashboard/content-stats',
    CONTENT_TREND: '/api/v1/dashboard/content-trend',
    ADMIN_RANKING: '/api/v1/dashboard/admin-ranking',
    ACTIVITY_HEATMAP: '/api/v1/dashboard/activity-heatmap',
    RECENT_ACTIVITY: '/api/v1/dashboard/recent-activity',
  },
  SECURITY_ALERTS: '/api/v1/security-alerts',
  MEDIA: {
    FOLDERS: '/api/v1/media/folders',
    FILES: '/api/v1/media/files',
    UPLOAD: '/api/v1/media/files/upload',
    BULK_DELETE: '/api/v1/media/files/bulk-delete',
    BULK_MOVE: '/api/v1/media/files/bulk-move',
    STORAGE_STATS: '/api/v1/media/storage-stats',
  },
  SETTINGS: '/api/v1/settings',
  SCHEDULES: '/api/v1/schedules',
  SCHEDULE_CALENDAR: '/api/v1/schedules/calendar',
  CRON_SCHEDULE: '/api/cron/schedule-executor',
  PUBLIC: {
    CONTENTS: '/api/public/v1/contents',
    MEDIA_RESIZE: '/api/public/v1/media',
    REGISTER: '/api/public/register',
    CHECK_LOGIN_ID: '/api/public/check-login-id',
    CHECK_EMAIL: '/api/public/check-email',
  },
  I18N: {
    TRANSLATION_STATS: '/api/v1/i18n/translation-stats',
  },
  SCHEDULER: {
    JOBS: '/api/v1/scheduler/jobs',
    EXECUTIONS: '/api/v1/scheduler/executions',
    STATS: '/api/v1/scheduler/stats',
    JOB_TYPES: '/api/v1/scheduler/job-types',
  },
  NOTIFICATIONS: {
    LIST: '/api/v1/notifications',
    UNREAD_COUNT: '/api/v1/notifications/unread-count',
    READ_ALL: '/api/v1/notifications/read-all',
    SETTINGS: '/api/v1/notifications/settings',
  },
  TRASH: {
    CONTENTS: '/api/v1/trash/contents',
    MEDIA: '/api/v1/trash/media',
    COUNT: '/api/v1/trash/count',
    EMPTY: '/api/v1/trash/empty',
  },
  API_KEYS: '/api/v1/api-keys',
  APPROVALS: '/api/v1/approvals',
  APPROVAL_COUNT: '/api/v1/approvals/count',
  REGISTRATIONS: '/api/v1/registrations',
  REGISTRATION_COUNT: '/api/v1/registrations/count',
} as const;

export const MENU_ITEMS = [
  { label: '대시보드', href: ROUTES.DASHBOARD, icon: 'LayoutDashboard' },
  { label: '관리자 관리', href: ROUTES.ADMIN_LIST, icon: 'Users' },
  { label: '로그인 이력', href: ROUTES.LOGIN_LOGS, icon: 'History' },
  { label: '앱 미리보기', href: ROUTES.APP_PREVIEW, icon: 'PlayCircle' },
] as const;

export const STATUS_LABELS: Record<AdminStatus, string> = {
  [AdminStatus.PENDING_APPROVAL]: '승인 대기',
  [AdminStatus.ACTIVE]: '활성',
  [AdminStatus.INACTIVE]: '비활성',
  [AdminStatus.LOCKED]: '잠금',
  [AdminStatus.REJECTED]: '거절됨',
};

export const STATUS_VARIANTS: Record<AdminStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  [AdminStatus.PENDING_APPROVAL]: 'outline',
  [AdminStatus.ACTIVE]: 'default',
  [AdminStatus.INACTIVE]: 'secondary',
  [AdminStatus.LOCKED]: 'destructive',
  [AdminStatus.REJECTED]: 'destructive',
};

export const CONTENT_STATUS_LABELS: Record<string, string> = {
  draft: '임시저장',
  review_requested: '검토 대기',
  approved: '승인됨',
  published: '게시',
  archived: '보관',
  deleted: '삭제됨',
};

export const CONTENT_STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  review_requested: 'outline',
  approved: 'default',
  published: 'default',
  archived: 'destructive',
  deleted: 'destructive',
};

export const FIELD_TYPE_LABELS: Record<string, string> = {
  text: '텍스트',
  textarea: '긴 텍스트',
  number: '숫자',
  image: '이미지 URL',
  file: '파일 URL',
  select: '선택',
  multiselect: '다중 선택',
  date: '날짜',
  datetime: '날짜시간',
  boolean: '예/아니오',
  url: 'URL',
  richtext: '리치텍스트',
};

export const ROLE_LABELS: Record<RoleName, string> = {
  [RoleName.SUPERADMIN]: '최고관리자',
  [RoleName.ADMIN]: '관리자',
  [RoleName.MANAGER]: '매니저',
  [RoleName.VIEWER]: '뷰어',
};

export const ACTION_LABELS: Record<string, string> = {
  [ActivityAction.LOGIN]: '로그인',
  [ActivityAction.LOGOUT]: '로그아웃',
  [ActivityAction.CREATE_ADMIN]: '관리자 생성',
  [ActivityAction.UPDATE_ADMIN]: '관리자 수정',
  [ActivityAction.DELETE_ADMIN]: '관리자 삭제',
  [ActivityAction.UPDATE_STATUS]: '상태 변경',
  [ActivityAction.RESET_PASSWORD]: '비밀번호 초기화',
  [ActivityAction.CREATE_MENU]: '메뉴 생성',
  [ActivityAction.UPDATE_MENU]: '메뉴 수정',
  [ActivityAction.DELETE_MENU]: '메뉴 삭제',
  [ActivityAction.REORDER_MENU]: '메뉴 순서 변경',
  [ActivityAction.UPDATE_ROLE_MENU]: '역할 메뉴 권한 수정',
  [ActivityAction.CREATE_CONTENT_TYPE]: '컨텐츠 유형 생성',
  [ActivityAction.UPDATE_CONTENT_TYPE]: '컨텐츠 유형 수정',
  [ActivityAction.DELETE_CONTENT_TYPE]: '컨텐츠 유형 삭제',
  [ActivityAction.CREATE_CONTENT]: '컨텐츠 생성',
  [ActivityAction.UPDATE_CONTENT]: '컨텐츠 수정',
  [ActivityAction.DELETE_CONTENT]: '컨텐츠 삭제',
  [ActivityAction.UPLOAD_MEDIA]: '미디어 업로드',
  [ActivityAction.DELETE_MEDIA]: '미디어 삭제',
  [ActivityAction.CREATE_FOLDER]: '폴더 생성',
  [ActivityAction.DELETE_FOLDER]: '폴더 삭제',
  [ActivityAction.ACKNOWLEDGE_ALERT]: '알림 확인',
  [ActivityAction.RESTORE_VERSION]: '버전 복원',
  [ActivityAction.CREATE_SCHEDULE]: '예약 생성',
  [ActivityAction.UPDATE_SCHEDULE]: '예약 수정',
  [ActivityAction.CANCEL_SCHEDULE]: '예약 취소',
  [ActivityAction.EXECUTE_SCHEDULE]: '예약 실행',
  [ActivityAction.UPDATE_LOCALE]: '번역 수정',
  [ActivityAction.UPDATE_SETTING]: '설정 수정',
  [ActivityAction.CREATE_ROLE]: '역할 생성',
  [ActivityAction.UPDATE_ROLE]: '역할 수정',
  [ActivityAction.DELETE_ROLE]: '역할 삭제',
  [ActivityAction.REQUEST_REVIEW]: '검토 요청',
  [ActivityAction.CANCEL_REVIEW]: '검토 요청 철회',
  [ActivityAction.APPROVE_CONTENT]: '컨텐츠 승인',
  [ActivityAction.REJECT_CONTENT]: '컨텐츠 반려',
  [ActivityAction.PUBLISH_CONTENT]: '컨텐츠 발행',
  [ActivityAction.REGISTER_ADMIN]: '관리자 가입 신청',
  [ActivityAction.APPROVE_ADMIN]: '관리자 가입 승인',
  [ActivityAction.REJECT_ADMIN]: '관리자 가입 거절',
  [ActivityAction.CREATE_JOB]: '작업 생성',
  [ActivityAction.UPDATE_JOB]: '작업 수정',
  [ActivityAction.DELETE_JOB]: '작업 삭제',
  [ActivityAction.TOGGLE_JOB]: '작업 토글',
  [ActivityAction.EXECUTE_JOB]: '작업 실행',
  [ActivityAction.SOFT_DELETE_CONTENT]: '컨텐츠 휴지통 이동',
  [ActivityAction.RESTORE_CONTENT]: '컨텐츠 복원',
  [ActivityAction.PERMANENT_DELETE_CONTENT]: '컨텐츠 영구 삭제',
  [ActivityAction.SOFT_DELETE_MEDIA]: '미디어 휴지통 이동',
  [ActivityAction.RESTORE_MEDIA]: '미디어 복원',
  [ActivityAction.PERMANENT_DELETE_MEDIA]: '미디어 영구 삭제',
  [ActivityAction.EMPTY_TRASH]: '휴지통 비우기',
  [ActivityAction.BULK_IMPORT]: '일괄 가져오기',
  [ActivityAction.BULK_EXPORT]: '일괄 내보내기',
  [ActivityAction.CREATE_API_KEY]: 'API Key 생성',
  [ActivityAction.UPDATE_API_KEY]: 'API Key 수정',
  [ActivityAction.DELETE_API_KEY]: 'API Key 삭제',
  [ActivityAction.ROTATE_API_KEY]: 'API Key 재발급',
  [ActivityAction.TOGGLE_API_KEY]: 'API Key 토글',
};

export const TARGET_TYPE_LABELS: Record<string, string> = {
  admin: '관리자',
  menu: '메뉴',
  content_type: '컨텐츠 유형',
  content: '컨텐츠',
  role: '역할',
  media_file: '미디어 파일',
  media_folder: '미디어 폴더',
  security_alert: '보안 알림',
  content_version: '컨텐츠 버전',
  content_schedule: '예약',
  content_locale: '번역',
  system_config: '시스템 설정',
  scheduler_job: '스케줄러 작업',
  notification: '알림',
  trash: '휴지통',
  api_key: 'API Key',
};

export const ACTION_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive'> = {
  [ActivityAction.CREATE_ADMIN]: 'default',
  [ActivityAction.CREATE_MENU]: 'default',
  [ActivityAction.CREATE_CONTENT_TYPE]: 'default',
  [ActivityAction.CREATE_CONTENT]: 'default',
  [ActivityAction.UPDATE_ADMIN]: 'secondary',
  [ActivityAction.UPDATE_MENU]: 'secondary',
  [ActivityAction.UPDATE_CONTENT_TYPE]: 'secondary',
  [ActivityAction.UPDATE_CONTENT]: 'secondary',
  [ActivityAction.UPDATE_STATUS]: 'secondary',
  [ActivityAction.RESET_PASSWORD]: 'secondary',
  [ActivityAction.REORDER_MENU]: 'secondary',
  [ActivityAction.UPDATE_ROLE_MENU]: 'secondary',
  [ActivityAction.DELETE_ADMIN]: 'destructive',
  [ActivityAction.DELETE_MENU]: 'destructive',
  [ActivityAction.DELETE_CONTENT_TYPE]: 'destructive',
  [ActivityAction.DELETE_CONTENT]: 'destructive',
  [ActivityAction.UPLOAD_MEDIA]: 'default',
  [ActivityAction.DELETE_MEDIA]: 'destructive',
  [ActivityAction.CREATE_FOLDER]: 'default',
  [ActivityAction.DELETE_FOLDER]: 'destructive',
  [ActivityAction.ACKNOWLEDGE_ALERT]: 'secondary',
  [ActivityAction.RESTORE_VERSION]: 'secondary',
  [ActivityAction.CREATE_SCHEDULE]: 'default',
  [ActivityAction.UPDATE_SCHEDULE]: 'secondary',
  [ActivityAction.CANCEL_SCHEDULE]: 'destructive',
  [ActivityAction.EXECUTE_SCHEDULE]: 'default',
  [ActivityAction.UPDATE_LOCALE]: 'secondary',
  [ActivityAction.UPDATE_SETTING]: 'secondary',
  [ActivityAction.CREATE_ROLE]: 'default',
  [ActivityAction.UPDATE_ROLE]: 'secondary',
  [ActivityAction.DELETE_ROLE]: 'destructive',
  [ActivityAction.REQUEST_REVIEW]: 'secondary',
  [ActivityAction.CANCEL_REVIEW]: 'secondary',
  [ActivityAction.APPROVE_CONTENT]: 'default',
  [ActivityAction.REJECT_CONTENT]: 'destructive',
  [ActivityAction.PUBLISH_CONTENT]: 'default',
  [ActivityAction.REGISTER_ADMIN]: 'default',
  [ActivityAction.APPROVE_ADMIN]: 'default',
  [ActivityAction.REJECT_ADMIN]: 'destructive',
  [ActivityAction.CREATE_JOB]: 'default',
  [ActivityAction.UPDATE_JOB]: 'secondary',
  [ActivityAction.DELETE_JOB]: 'destructive',
  [ActivityAction.TOGGLE_JOB]: 'secondary',
  [ActivityAction.EXECUTE_JOB]: 'default',
  [ActivityAction.SOFT_DELETE_CONTENT]: 'destructive',
  [ActivityAction.RESTORE_CONTENT]: 'default',
  [ActivityAction.PERMANENT_DELETE_CONTENT]: 'destructive',
  [ActivityAction.SOFT_DELETE_MEDIA]: 'destructive',
  [ActivityAction.RESTORE_MEDIA]: 'default',
  [ActivityAction.PERMANENT_DELETE_MEDIA]: 'destructive',
  [ActivityAction.EMPTY_TRASH]: 'destructive',
  [ActivityAction.BULK_IMPORT]: 'default',
  [ActivityAction.BULK_EXPORT]: 'secondary',
  [ActivityAction.CREATE_API_KEY]: 'default',
  [ActivityAction.UPDATE_API_KEY]: 'secondary',
  [ActivityAction.DELETE_API_KEY]: 'destructive',
  [ActivityAction.ROTATE_API_KEY]: 'secondary',
  [ActivityAction.TOGGLE_API_KEY]: 'secondary',
};

export const SCHEDULE_STATUS_LABELS: Record<string, string> = {
  PENDING: '대기',
  EXECUTED: '실행됨',
  CANCELLED: '취소됨',
  FAILED: '실패',
};

export const SCHEDULE_STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  PENDING: 'outline',
  EXECUTED: 'default',
  CANCELLED: 'secondary',
  FAILED: 'destructive',
};

export const TRANSLATION_STATUS_LABELS: Record<string, string> = {
  DRAFT: '초안',
  COMPLETE: '완료',
  NEEDS_UPDATE: '업데이트 필요',
};

export const TRANSLATION_STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  DRAFT: 'secondary',
  COMPLETE: 'default',
  NEEDS_UPDATE: 'destructive',
};

export const SEVERITY_LABELS: Record<string, string> = {
  critical: '심각',
  high: '높음',
  medium: '보통',
  low: '낮음',
};

export const SEVERITY_VARIANTS: Record<string, 'destructive' | 'default' | 'secondary' | 'outline'> = {
  critical: 'destructive',
  high: 'destructive',
  medium: 'default',
  low: 'secondary',
};

export const JOB_STATUS_LABELS: Record<string, string> = {
  RUNNING: '실행 중',
  SUCCESS: '성공',
  FAILED: '실패',
  TIMEOUT: '타임아웃',
  SKIPPED: '건너뜀',
};

export const JOB_STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  RUNNING: 'outline',
  SUCCESS: 'default',
  FAILED: 'destructive',
  TIMEOUT: 'destructive',
  SKIPPED: 'secondary',
};

export const JOB_TYPE_LABELS: Record<string, string> = {
  CONTENT_PUBLISH: '컨텐츠 발행',
  MEDIA_CLEANUP: '미디어 정리',
  AUDIT_LOG_CLEANUP: '감사 로그 정리',
  REGISTRATION_CLEANUP: '가입 거절 정리',
  VERSION_CLEANUP: '버전 정리',
  HTTP_CALL: 'HTTP 호출',
  EXECUTION_CLEANUP: '실행 이력 정리',
  TRASH_CLEANUP: '휴지통 정리',
  NOTIFICATION_CLEANUP: '알림 정리',
  RATE_COUNTER_CLEANUP: 'Rate Counter 정리',
  API_USAGE_LOG_CLEANUP: 'API 사용 로그 정리',
};

export const NOTIFICATION_EVENT_LABELS: Record<string, string> = {
  CONTENT_REVIEW_REQUESTED: '컨텐츠 검토 요청',
  CONTENT_APPROVED: '컨텐츠 승인',
  CONTENT_REJECTED: '컨텐츠 반려',
  CONTENT_PUBLISHED: '컨텐츠 발행',
  ADMIN_REGISTERED: '관리자 가입 신청',
  ADMIN_APPROVED: '관리자 가입 승인',
  ADMIN_REJECTED: '관리자 가입 거절',
  JOB_FAILED: '스케줄러 실패',
  JOB_TIMEOUT: '스케줄러 시간 초과',
  SECURITY_ALERT: '보안 알림',
  CONTENT_DELETED: '컨텐츠 삭제',
  MEDIA_DELETED: '미디어 삭제',
};

export const NOTIFICATION_EVENT_ICONS: Record<string, string> = {
  CONTENT_REVIEW_REQUESTED: 'ClipboardCheck',
  CONTENT_APPROVED: 'CheckCircle',
  CONTENT_REJECTED: 'XCircle',
  CONTENT_PUBLISHED: 'Globe',
  ADMIN_REGISTERED: 'UserPlus',
  JOB_FAILED: 'AlertTriangle',
  JOB_TIMEOUT: 'Timer',
  SECURITY_ALERT: 'Shield',
  CONTENT_DELETED: 'Trash2',
  MEDIA_DELETED: 'Trash2',
};
