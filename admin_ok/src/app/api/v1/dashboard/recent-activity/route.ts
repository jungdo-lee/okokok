export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

interface RecentActivity {
  id: string;
  admin_name: string;
  action: string;
  target_type: string;
  target_id: string;
  target_label: string;
  created_at: string;
}

interface RecentActivityResponse {
  data: RecentActivity[];
  next_cursor: string | null;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('target_type') || '';
    const cursor = searchParams.get('cursor') || '';
    const limit = 20;

    const supabase = createAdminSupabaseClient();

    let query = supabase
      .from('admin_activity_log')
      .select('id, admin_name, action, target_type, target_id, target_label, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    // Filter by target_type if provided
    if (targetType) {
      query = query.eq('target_type', targetType);
    }

    // Cursor pagination: fetch items with id less than cursor
    if (cursor) {
      query = query.lt('id', cursor);
    }

    const { data: activityData, error } = await query;

    if (error) {
      console.error('Recent activity error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '데이터 조회 실패' }, { status: 500 });
    }

    // Determine next cursor
    const nextCursor = activityData && activityData.length === limit
      ? activityData[activityData.length - 1].id
      : null;

    const response: RecentActivityResponse = {
      data: activityData || [],
      next_cursor: nextCursor,
    };

    return NextResponse.json<ApiResponse<RecentActivityResponse>>({ success: true, data: response });
  } catch (err) {
    console.error('Recent activity error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
