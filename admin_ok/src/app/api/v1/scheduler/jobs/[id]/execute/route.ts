export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { getHandler } from '@/lib/scheduler/handlers';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import type { SchedulerJob } from '@/types/scheduler';

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/scheduler'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { id } = params;
    const supabase = createAdminSupabaseClient();

    const { data: job } = await supabase
      .from('scheduler_job')
      .select('*')
      .eq('id', id)
      .single();

    if (!job) {
      return NextResponse.json<ApiResponse>({ success: false, error: '작업을 찾을 수 없습니다.' }, { status: 404 });
    }

    const handler = getHandler(job.job_type);
    if (!handler) {
      return NextResponse.json<ApiResponse>({ success: false, error: '알 수 없는 작업 유형입니다.' }, { status: 400 });
    }

    // Create execution record
    const { data: execution } = await supabase
      .from('scheduler_execution')
      .insert({
        job_id: id,
        status: 'RUNNING',
        triggered_by: 'MANUAL',
      })
      .select('id')
      .single();

    if (!execution) {
      return NextResponse.json<ApiResponse>({ success: false, error: '실행 레코드 생성 실패' }, { status: 500 });
    }

    const startTime = Date.now();

    try {
      const result = await handler.execute(job as SchedulerJob);
      const status = result.success ? 'SUCCESS' : 'FAILED';

      await supabase
        .from('scheduler_execution')
        .update({
          status,
          finished_at: new Date().toISOString(),
          duration_ms: Date.now() - startTime,
          result: result.data || undefined,
          error_message: result.success ? undefined : result.message,
        })
        .eq('id', execution.id);

      // Update last_run_at
      await supabase
        .from('scheduler_job')
        .update({ last_run_at: new Date().toISOString() })
        .eq('id', id);

      logActivity({
        admin_id: user.id,
        admin_name: user.name,
        action: ActivityAction.EXECUTE_JOB,
        target_type: 'scheduler_job',
        target_id: id,
        target_label: job.name,
        details: { execution_id: execution.id, status },
      }).catch(console.error);

      // Fetch updated execution
      const { data: updatedExec } = await supabase
        .from('scheduler_execution')
        .select('*')
        .eq('id', execution.id)
        .single();

      return NextResponse.json<ApiResponse>({ success: true, data: updatedExec });
    } catch (err) {
      await supabase
        .from('scheduler_execution')
        .update({
          status: 'FAILED',
          finished_at: new Date().toISOString(),
          duration_ms: Date.now() - startTime,
          error_message: err instanceof Error ? err.message : String(err),
        })
        .eq('id', execution.id);

      return NextResponse.json<ApiResponse>({
        success: false,
        error: err instanceof Error ? err.message : '작업 실행 중 오류가 발생했습니다.',
      }, { status: 500 });
    }
  } catch (err) {
    console.error('Scheduler job execute error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
