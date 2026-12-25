export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';
import { ActivityLogListResponse } from '@/types/admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/logs/activity'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '활동 이력 조회 권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT))));
    const start_date = searchParams.get('start_date') || '';
    const end_date = searchParams.get('end_date') || '';
    const admin_id = searchParams.get('admin_id') || '';
    const action = searchParams.get('action') || '';
    const target_type = searchParams.get('target_type') || '';
    const keyword = searchParams.get('keyword') || '';

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('admin_activity_log')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (start_date) {
      query = query.gte('created_at', start_date);
    }
    if (end_date) {
      query = query.lte('created_at', `${end_date}T23:59:59.999Z`);
    }
    if (admin_id) {
      query = query.eq('admin_id', admin_id);
    }
    if (action) {
      const actions = action.split(',').map(a => a.trim()).filter(Boolean);
      if (actions.length === 1) {
        query = query.eq('action', actions[0]);
      } else if (actions.length > 1) {
        query = query.in('action', actions);
      }
    }
    if (target_type) {
      const types = target_type.split(',').map(t => t.trim()).filter(Boolean);
      if (types.length === 1) {
        query = query.eq('target_type', types[0]);
      } else if (types.length > 1) {
        query = query.in('target_type', types);
      }
    }
    if (keyword) {
      query = query.or(`admin_name.ilike.%${keyword}%,target_label.ilike.%${keyword}%`);
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('Activity log error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '활동 이력 조회 실패' }, { status: 500 });
    }

    const response: ActivityLogListResponse = {
      data: data || [],
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    };

    return NextResponse.json<ApiResponse<ActivityLogListResponse>>({ success: true, data: response });
  } catch (err) {
    console.error('Activity log error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
