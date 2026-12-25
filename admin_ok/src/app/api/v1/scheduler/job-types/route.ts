export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';
import type { JobTypeMetadata } from '@/types/scheduler';

const JOB_TYPE_METADATA: JobTypeMetadata[] = [
  {
    type: 'CONTENT_PUBLISH',
    label: '컨텐츠 발행',
    description: '예약된 컨텐츠를 자동으로 발행합니다.',
    config_schema: {},
  },
  {
    type: 'MEDIA_CLEANUP',
    label: '미디어 정리',
    description: '참조되지 않는 미디어 파일을 정리합니다.',
    config_schema: {
      retention_days: { type: 'number', label: '보관 기간(일)', default: 30, required: true },
    },
  },
  {
    type: 'AUDIT_LOG_CLEANUP',
    label: '감사 로그 정리',
    description: '오래된 활동 로그를 정리합니다.',
    config_schema: {
      retention_days: { type: 'number', label: '보관 기간(일)', default: 90, required: true },
    },
  },
  {
    type: 'REGISTRATION_CLEANUP',
    label: '가입 거절 정리',
    description: '거절된 관리자 가입 신청을 정리합니다.',
    config_schema: {
      retention_days: { type: 'number', label: '보관 기간(일)', default: 30, required: true },
    },
  },
  {
    type: 'VERSION_CLEANUP',
    label: '버전 정리',
    description: '오래된 컨텐츠 버전을 정리합니다.',
    config_schema: {
      keep_versions: { type: 'number', label: '유지할 버전 수', default: 10, required: true },
    },
  },
  {
    type: 'HTTP_CALL',
    label: 'HTTP 호출',
    description: '외부 URL로 HTTP 요청을 보냅니다.',
    config_schema: {
      url: { type: 'string', label: 'URL', required: true },
      method: { type: 'string', label: 'HTTP 메서드', default: 'GET' },
      headers: { type: 'json', label: '헤더 (JSON)' },
      body: { type: 'string', label: '요청 본문' },
    },
  },
  {
    type: 'EXECUTION_CLEANUP',
    label: '실행 이력 정리',
    description: '오래된 스케줄러 실행 이력을 정리합니다.',
    config_schema: {
      retention_days: { type: 'number', label: '보관 기간(일)', default: 30, required: true },
    },
  },
  {
    type: 'TRASH_CLEANUP',
    label: '휴지통 정리',
    description: '보관 기간이 지난 삭제된 컨텐츠와 미디어를 영구 삭제합니다.',
    config_schema: {
      retention_days: { type: 'number', label: '보관 기간(일)', default: 30, required: true },
    },
  },
  {
    type: 'NOTIFICATION_CLEANUP',
    label: '알림 정리',
    description: '오래된 알림 및 채널 로그를 정리합니다.',
    config_schema: {
      retention_days: { type: 'number', label: '보관 기간(일)', default: 90, required: true },
    },
  },
  {
    type: 'RATE_COUNTER_CLEANUP',
    label: 'Rate Counter 정리',
    description: '만료된 API rate counter 레코드를 정리합니다.',
    config_schema: {},
  },
  {
    type: 'API_USAGE_LOG_CLEANUP',
    label: 'API 사용 로그 정리',
    description: '보관 기간이 지난 API 사용 로그를 정리합니다.',
    config_schema: {
      retention_days: { type: 'number', label: '보관 기간(일)', default: 90, required: true },
    },
  },
];

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/scheduler'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data: JOB_TYPE_METADATA });
  } catch (err) {
    console.error('Scheduler job types error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
