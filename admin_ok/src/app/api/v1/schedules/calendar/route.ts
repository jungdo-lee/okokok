export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '인증이 필요합니다.' },
        { status: 401 }
      );
    }
    if (!(await hasMenuPermission(user, '/schedules'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '권한이 없습니다.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const month = searchParams.get('month'); // Format: 2026-02

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '올바른 월 형식이 아닙니다. (YYYY-MM)' },
        { status: 400 }
      );
    }

    const [year, monthNum] = month.split('-');
    const startDate = `${year}-${monthNum}-01`;
    const endDate = new Date(parseInt(year), parseInt(monthNum), 0).toISOString().split('T')[0];

    const supabase = createAdminSupabaseClient();

    const { data: schedules, error } = await supabase
      .from('content_schedule')
      .select('id, content_id, schedule_type, scheduled_at, status, content(id, data)')
      .gte('scheduled_at', startDate)
      .lte('scheduled_at', `${endDate}T23:59:59`)
      .order('scheduled_at', { ascending: true });

    if (error) {
      console.error('Calendar schedules error:', error);
      return NextResponse.json<ApiResponse>(
        { success: false, error: '캘린더 조회 오류' },
        { status: 500 }
      );
    }

    // Group by date
    const calendar: Record<string, unknown[]> = {};
    (schedules || []).forEach((schedule) => {
      const date = schedule.scheduled_at.split('T')[0];
      if (!calendar[date]) {
        calendar[date] = [];
      }
      calendar[date].push({
        id: schedule.id,
        content_id: schedule.content_id,
        schedule_type: schedule.schedule_type,
        scheduled_at: schedule.scheduled_at,
        status: schedule.status,
        content: schedule.content,
      });
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      data: calendar,
    });
  } catch (err) {
    console.error('Calendar schedules error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '캘린더 조회 오류' },
      { status: 500 }
    );
  }
}
