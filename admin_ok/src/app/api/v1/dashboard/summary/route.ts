export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

interface DashboardSummary {
  content: {
    total: number;
    published: number;
    draft: number;
    change_percent: number;
  };
  activity: {
    today: number;
  };
  admins: {
    active_today: number;
    total_active: number;
  };
  storage: {
    total_bytes: number;
    total_mb: number;
  };
  pending_approvals: number;
  pending_registrations: number;
  scheduler: {
    active_jobs: number;
    failed_today: number;
  };
  public_api: {
    today_requests: number;
    active_keys: number;
    error_rate: number;
  };
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'today';

    const supabase = createAdminSupabaseClient();

    // Calculate date ranges
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    let currentStart: Date;
    let previousStart: Date;
    let previousEnd: Date;

    switch (period) {
      case 'week':
        currentStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        previousStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
        previousEnd = currentStart;
        break;
      case 'month':
        currentStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        previousStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
        previousEnd = currentStart;
        break;
      default: // today
        currentStart = todayStart;
        previousStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
        previousEnd = todayStart;
    }

    // Get content counts
    const { data: contentData } = await supabase
      .from('content')
      .select('status, created_at');

    const currentContent = contentData?.filter(c => new Date(c.created_at) >= currentStart) || [];
    const previousContent = contentData?.filter(c => {
      const date = new Date(c.created_at);
      return date >= previousStart && date < previousEnd;
    }) || [];

    const total = contentData?.length || 0;
    const published = contentData?.filter(c => c.status === 'published').length || 0;
    const draft = contentData?.filter(c => c.status === 'draft').length || 0;

    const currentCount = currentContent.length;
    const previousCount = previousContent.length;
    const changePercent = previousCount > 0
      ? Math.round(((currentCount - previousCount) / previousCount) * 100)
      : currentCount > 0 ? 100 : 0;

    // Get today's activity count
    const { count: activityCount } = await supabase
      .from('admin_activity_log')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStart.toISOString());

    // Get today's unique admin logins
    const { data: loginData } = await supabase
      .from('admin_login_log')
      .select('admin_id')
      .eq('status', 'success')
      .gte('created_at', todayStart.toISOString());

    const uniqueAdmins = new Set(loginData?.map(l => l.admin_id) || []).size;

    // Get active admin count
    const { count: activeAdminCount } = await supabase
      .from('admin')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'active');

    // Get total file size
    const { data: mediaFiles } = await supabase
      .from('media_file')
      .select('file_size');

    const totalBytes = mediaFiles?.reduce((sum, f) => sum + (f.file_size || 0), 0) || 0;
    const totalMb = Math.round((totalBytes / (1024 * 1024)) * 100) / 100;

    // Get pending approval counts
    const { count: pendingApprovals } = await supabase
      .from('content')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'review_requested');

    const { count: pendingRegistrations } = await supabase
      .from('admin')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending_approval');

    // Get scheduler stats
    const { count: schedulerActiveJobs } = await supabase
      .from('scheduler_job')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    const { count: schedulerFailedToday } = await supabase
      .from('scheduler_execution')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'FAILED')
      .gte('started_at', todayStart.toISOString());

    // Get public API stats
    const { count: apiTodayRequests } = await supabase
      .from('api_key_usage_log')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStart.toISOString());

    const { count: apiActiveKeys } = await supabase
      .from('api_key')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true);

    const { count: apiTodayErrors } = await supabase
      .from('api_key_usage_log')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', todayStart.toISOString())
      .gte('status_code', 400);

    const apiErrorRate = (apiTodayRequests || 0) > 0
      ? Math.round(((apiTodayErrors || 0) / (apiTodayRequests || 1)) * 100 * 10) / 10
      : 0;

    const summary: DashboardSummary = {
      content: {
        total,
        published,
        draft,
        change_percent: changePercent,
      },
      activity: {
        today: activityCount || 0,
      },
      admins: {
        active_today: uniqueAdmins,
        total_active: activeAdminCount || 0,
      },
      storage: {
        total_bytes: totalBytes,
        total_mb: totalMb,
      },
      pending_approvals: pendingApprovals || 0,
      pending_registrations: pendingRegistrations || 0,
      scheduler: {
        active_jobs: schedulerActiveJobs || 0,
        failed_today: schedulerFailedToday || 0,
      },
      public_api: {
        today_requests: apiTodayRequests || 0,
        active_keys: apiActiveKeys || 0,
        error_rate: apiErrorRate,
      },
    };

    return NextResponse.json<ApiResponse<DashboardSummary>>({ success: true, data: summary });
  } catch (err) {
    console.error('Dashboard summary error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
