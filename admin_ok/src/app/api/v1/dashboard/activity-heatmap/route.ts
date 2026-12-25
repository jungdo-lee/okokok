export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

interface ActivityHeatmap {
  day: number; // 0=Sunday, 6=Saturday
  hour: number; // 0-23
  count: number;
}

export async function GET(_request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const supabase = createAdminSupabaseClient();

    // Get activity logs from last 4 weeks
    const now = new Date();
    const fourWeeksAgo = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);

    const { data: activityData } = await supabase
      .from('admin_activity_log')
      .select('created_at')
      .gte('created_at', fourWeeksAgo.toISOString());

    if (!activityData) {
      return NextResponse.json<ApiResponse>({ success: false, error: '데이터 조회 실패' }, { status: 500 });
    }

    // Initialize heatmap grid (7 days x 24 hours)
    const heatmapMap = new Map<string, number>();
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        heatmapMap.set(`${day}-${hour}`, 0);
      }
    }

    // Count activities by day and hour
    activityData.forEach(activity => {
      const date = new Date(activity.created_at);
      const day = date.getDay(); // 0=Sunday
      const hour = date.getHours(); // 0-23
      const key = `${day}-${hour}`;
      heatmapMap.set(key, (heatmapMap.get(key) || 0) + 1);
    });

    // Convert to array
    const result: ActivityHeatmap[] = Array.from(heatmapMap.entries()).map(([key, count]) => {
      const [day, hour] = key.split('-').map(Number);
      return { day, hour, count };
    });

    return NextResponse.json<ApiResponse<ActivityHeatmap[]>>({ success: true, data: result });
  } catch (err) {
    console.error('Activity heatmap error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
