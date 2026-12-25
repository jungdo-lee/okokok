export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { contentPublishHandler } from '@/lib/scheduler/handlers/content-publish';
import { ApiResponse } from '@/types/auth';
import type { SchedulerJob } from '@/types/scheduler';

// Legacy external cron endpoint — delegates to the scheduler handler.
// Kept for backward compatibility with existing cron triggers.
export async function POST() {
  try {
    const dummyJob: SchedulerJob = {
      id: 'cron-legacy',
      name: 'Legacy Content Publish',
      job_type: 'CONTENT_PUBLISH',
      cron_expression: '* * * * *',
      config: {},
      is_active: true,
      timeout_seconds: 300,
      max_retries: 3,
      retry_delay_seconds: 60,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const result = await contentPublishHandler.execute(dummyJob);

    return NextResponse.json<ApiResponse>({
      success: result.success,
      data: result.data,
    });
  } catch (err) {
    console.error('Schedule executor error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '스케줄 실행 오류' }, { status: 500 });
  }
}
