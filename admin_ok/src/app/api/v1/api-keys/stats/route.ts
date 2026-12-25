export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/api-keys'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30', 10);

    const supabase = createAdminSupabaseClient();
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Total active keys
    const { count: activeKeys } = await supabase
      .from('api_key')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    // Total keys
    const { count: totalKeys } = await supabase
      .from('api_key')
      .select('id', { count: 'exact', head: true });

    // Today's requests
    const { count: todayRequests } = await supabase
      .from('api_key_usage_log')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStart.toISOString());

    // Today's errors (4xx, 5xx)
    const { count: todayErrors } = await supabase
      .from('api_key_usage_log')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStart.toISOString())
      .gte('status_code', 400);

    // Requests by day (last N days)
    const { data: usageLogs } = await supabase
      .from('api_key_usage_log')
      .select('created_at, status_code, response_time_ms, endpoint')
      .gte('created_at', cutoff)
      .order('created_at', { ascending: true });

    // Aggregate by day
    const byDay: Record<string, { count: number; errors: number; totalTime: number }> = {};
    let totalResponseTime = 0;
    let responseTimeCount = 0;

    for (const log of usageLogs || []) {
      const day = log.created_at.split('T')[0];
      if (!byDay[day]) byDay[day] = { count: 0, errors: 0, totalTime: 0 };
      byDay[day].count++;
      if (log.status_code >= 400) byDay[day].errors++;
      if (log.response_time_ms) {
        byDay[day].totalTime += log.response_time_ms;
        totalResponseTime += log.response_time_ms;
        responseTimeCount++;
      }
    }

    const requestsByDay = Object.entries(byDay)
      .map(([date, stats]) => ({ date, count: stats.count, errors: stats.errors }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Top endpoints
    const endpointCounts: Record<string, number> = {};
    for (const log of usageLogs || []) {
      endpointCounts[log.endpoint] = (endpointCounts[log.endpoint] || 0) + 1;
    }
    const topEndpoints = Object.entries(endpointCounts)
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        total_keys: totalKeys || 0,
        active_keys: activeKeys || 0,
        today_requests: todayRequests || 0,
        today_errors: todayErrors || 0,
        avg_response_time: responseTimeCount > 0 ? Math.round(totalResponseTime / responseTimeCount) : 0,
        requests_by_day: requestsByDay,
        top_endpoints: topEndpoints,
      },
    });
  } catch (err) {
    console.error('API key stats error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
