export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { isValidCron, getNextRunAt } from '@/lib/scheduler/cron-utils';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function GET(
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

    const { data: job, error } = await supabase
      .from('scheduler_job')
      .select('*, creator:admin!scheduler_job_created_by_fkey(name)')
      .eq('id', id)
      .single();

    if (error || !job) {
      return NextResponse.json<ApiResponse>({ success: false, error: '작업을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Get recent executions
    const { data: executions } = await supabase
      .from('scheduler_execution')
      .select('*')
      .eq('job_id', id)
      .order('started_at', { ascending: false })
      .limit(20);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { ...job, recent_executions: executions || [] },
    });
  } catch (err) {
    console.error('Scheduler job detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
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
    const body = await request.json();
    const supabase = createAdminSupabaseClient();

    // Get existing job for before data
    const { data: existing } = await supabase
      .from('scheduler_job')
      .select('*')
      .eq('id', id)
      .single();

    if (!existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '작업을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Validate cron if changed
    if (body.cron_expression && !isValidCron(body.cron_expression)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '유효하지 않은 크론 표현식입니다.' }, { status: 400 });
    }

    // Check name uniqueness if changed
    if (body.name && body.name.trim() !== existing.name) {
      const { data: dup } = await supabase
        .from('scheduler_job')
        .select('id')
        .eq('name', body.name.trim())
        .neq('id', id)
        .single();
      if (dup) {
        return NextResponse.json<ApiResponse>({ success: false, error: '이미 존재하는 작업 이름입니다.' }, { status: 400 });
      }
    }

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.cron_expression !== undefined) updateData.cron_expression = body.cron_expression;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.config !== undefined) updateData.config = body.config;
    if (body.timeout_seconds !== undefined) updateData.timeout_seconds = body.timeout_seconds;
    if (body.max_retries !== undefined) updateData.max_retries = body.max_retries;
    if (body.retry_delay_seconds !== undefined) updateData.retry_delay_seconds = body.retry_delay_seconds;

    // Recompute next_run_at if cron changed
    if (body.cron_expression && body.cron_expression !== existing.cron_expression) {
      const nextRun = existing.is_active ? getNextRunAt(body.cron_expression) : null;
      updateData.next_run_at = nextRun?.toISOString() || null;
    }

    const { data: updated, error } = await supabase
      .from('scheduler_job')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_JOB,
      target_type: 'scheduler_job',
      target_id: id,
      target_label: updated.name,
      before: existing,
      after: updated,
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('Scheduler job update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(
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
      .select('name')
      .eq('id', id)
      .single();

    if (!job) {
      return NextResponse.json<ApiResponse>({ success: false, error: '작업을 찾을 수 없습니다.' }, { status: 404 });
    }

    const { error } = await supabase
      .from('scheduler_job')
      .delete()
      .eq('id', id);

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.DELETE_JOB,
      target_type: 'scheduler_job',
      target_id: id,
      target_label: job.name,
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: { id } });
  } catch (err) {
    console.error('Scheduler job delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
