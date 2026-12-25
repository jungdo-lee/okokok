export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { getNextRunAt } from '@/lib/scheduler/cron-utils';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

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

    const newActive = !job.is_active;
    const nextRunAt = newActive ? getNextRunAt(job.cron_expression) : null;

    const { data: updated, error } = await supabase
      .from('scheduler_job')
      .update({
        is_active: newActive,
        next_run_at: nextRunAt?.toISOString() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.TOGGLE_JOB,
      target_type: 'scheduler_job',
      target_id: id,
      target_label: job.name,
      details: { is_active: newActive },
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('Scheduler job toggle error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
