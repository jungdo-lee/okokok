export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { isValidCron, getNextRunAt } from '@/lib/scheduler/cron-utils';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import type { SchedulerJobType } from '@/types/scheduler';

const VALID_JOB_TYPES: SchedulerJobType[] = [
  'CONTENT_PUBLISH', 'MEDIA_CLEANUP', 'AUDIT_LOG_CLEANUP',
  'REGISTRATION_CLEANUP', 'VERSION_CLEANUP', 'HTTP_CALL', 'EXECUTION_CLEANUP',
  'TRASH_CLEANUP', 'NOTIFICATION_CLEANUP', 'RATE_COUNTER_CLEANUP', 'API_USAGE_LOG_CLEANUP',
];

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/scheduler'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const search = searchParams.get('search') || '';
    const isActive = searchParams.get('is_active');
    const jobType = searchParams.get('job_type');
    const offset = (page - 1) * limit;

    const supabase = createAdminSupabaseClient();

    let query = supabase
      .from('scheduler_job')
      .select('*, creator:admin!scheduler_job_created_by_fkey(name)', { count: 'exact' });

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }
    if (isActive === 'true') query = query.eq('is_active', true);
    if (isActive === 'false') query = query.eq('is_active', false);
    if (jobType) query = query.eq('job_type', jobType);

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        data: data || [],
        total: count || 0,
        page,
        limit,
        total_pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (err) {
    console.error('Scheduler jobs list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/scheduler'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, job_type, cron_expression, description, config, is_active, timeout_seconds, max_retries, retry_delay_seconds } = body;

    if (!name?.trim()) {
      return NextResponse.json<ApiResponse>({ success: false, error: '작업 이름을 입력해주세요.' }, { status: 400 });
    }
    if (!VALID_JOB_TYPES.includes(job_type)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '유효하지 않은 작업 유형입니다.' }, { status: 400 });
    }
    if (!isValidCron(cron_expression)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '유효하지 않은 크론 표현식입니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Check name uniqueness
    const { data: existing } = await supabase
      .from('scheduler_job')
      .select('id')
      .eq('name', name.trim())
      .single();

    if (existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이미 존재하는 작업 이름입니다.' }, { status: 400 });
    }

    const active = is_active !== false;
    const nextRunAt = active ? getNextRunAt(cron_expression) : null;

    const { data: created, error } = await supabase
      .from('scheduler_job')
      .insert({
        name: name.trim(),
        job_type,
        cron_expression,
        description: description || null,
        config: config || {},
        is_active: active,
        timeout_seconds: timeout_seconds || 300,
        max_retries: max_retries ?? 3,
        retry_delay_seconds: retry_delay_seconds || 60,
        next_run_at: nextRunAt?.toISOString() || null,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_JOB,
      target_type: 'scheduler_job',
      target_id: created.id,
      target_label: name.trim(),
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: created }, { status: 201 });
  } catch (err) {
    console.error('Scheduler job create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
