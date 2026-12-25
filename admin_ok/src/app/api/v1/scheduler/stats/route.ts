export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/scheduler'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayISO = todayStart.toISOString();

    // Total and active jobs
    const { count: totalJobs } = await supabase
      .from('scheduler_job')
      .select('id', { count: 'exact', head: true });

    const { count: activeJobs } = await supabase
      .from('scheduler_job')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    // Today's executions
    const { count: totalExecToday } = await supabase
      .from('scheduler_execution')
      .select('id', { count: 'exact', head: true })
      .gte('started_at', todayISO);

    const { count: failedExecToday } = await supabase
      .from('scheduler_execution')
      .select('id', { count: 'exact', head: true })
      .gte('started_at', todayISO)
      .eq('status', 'FAILED');

    // Average duration (last 24h)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: recentExecs } = await supabase
      .from('scheduler_execution')
      .select('duration_ms')
      .gte('started_at', oneDayAgo)
      .not('duration_ms', 'is', null);

    const avgDuration = recentExecs?.length
      ? Math.round(recentExecs.reduce((sum, e) => sum + (e.duration_ms || 0), 0) / recentExecs.length)
      : 0;

    // Recent failures
    const { data: recentFailures } = await supabase
      .from('scheduler_execution')
      .select('*, job:scheduler_job(name, job_type)')
      .eq('status', 'FAILED')
      .order('started_at', { ascending: false })
      .limit(5);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        total_jobs: totalJobs || 0,
        active_jobs: activeJobs || 0,
        total_executions_today: totalExecToday || 0,
        failed_executions_today: failedExecToday || 0,
        avg_duration_ms: avgDuration,
        recent_failures: recentFailures || [],
      },
    });
  } catch (err) {
    console.error('Scheduler stats error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
