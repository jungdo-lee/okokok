export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

interface AdminRanking {
  admin_id: string;
  admin_name: string;
  create_count: number;
  update_count: number;
  delete_count: number;
  total_count: number;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'week';

    const supabase = createAdminSupabaseClient();

    // Calculate start date
    const now = new Date();
    const daysBack = period === 'month' ? 30 : 7;
    const startDate = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);

    // Fetch activity logs
    const { data: activityData } = await supabase
      .from('admin_activity_log')
      .select('admin_id, admin_name, action')
      .gte('created_at', startDate.toISOString());

    if (!activityData) {
      return NextResponse.json<ApiResponse>({ success: false, error: '데이터 조회 실패' }, { status: 500 });
    }

    // Group by admin and categorize actions
    const rankingMap = new Map<string, {
      admin_name: string;
      create_count: number;
      update_count: number;
      delete_count: number;
    }>();

    activityData.forEach(activity => {
      const adminId = activity.admin_id;
      if (!rankingMap.has(adminId)) {
        rankingMap.set(adminId, {
          admin_name: activity.admin_name,
          create_count: 0,
          update_count: 0,
          delete_count: 0,
        });
      }

      const stats = rankingMap.get(adminId)!;
      const actionLower = activity.action.toLowerCase();

      if (actionLower.includes('create') || actionLower.includes('생성')) {
        stats.create_count++;
      } else if (actionLower.includes('update') || actionLower.includes('수정')) {
        stats.update_count++;
      } else if (actionLower.includes('delete') || actionLower.includes('삭제')) {
        stats.delete_count++;
      }
    });

    // Convert to array and calculate totals
    const result: AdminRanking[] = Array.from(rankingMap.entries())
      .map(([admin_id, stats]) => ({
        admin_id,
        admin_name: stats.admin_name,
        create_count: stats.create_count,
        update_count: stats.update_count,
        delete_count: stats.delete_count,
        total_count: stats.create_count + stats.update_count + stats.delete_count,
      }))
      .sort((a, b) => b.total_count - a.total_count)
      .slice(0, 10);

    return NextResponse.json<ApiResponse<AdminRanking[]>>({ success: true, data: result });
  } catch (err) {
    console.error('Admin ranking error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
