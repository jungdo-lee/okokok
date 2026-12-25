export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';
import { PAGINATION } from '@/constants';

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
    const page = parseInt(searchParams.get('page') || String(PAGINATION.DEFAULT_PAGE));
    const limit = Math.min(
      parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT)),
      PAGINATION.MAX_LIMIT
    );
    const status = searchParams.get('status');
    const from_date = searchParams.get('from_date');
    const to_date = searchParams.get('to_date');

    const supabase = createAdminSupabaseClient();

    let query = supabase
      .from('content_schedule')
      .select('*, content(id, data, status, content_type_id), creator:created_by(name)', {
        count: 'exact',
      });

    // Filters
    if (status) {
      query = query.eq('status', status);
    }
    if (from_date) {
      query = query.gte('scheduled_at', from_date);
    }
    if (to_date) {
      query = query.lte('scheduled_at', to_date);
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    // Order
    query = query.order('scheduled_at', { ascending: true });

    const { data: schedules, error, count } = await query;

    if (error) {
      console.error('List schedules error:', error);
      return NextResponse.json<ApiResponse>(
        { success: false, error: '예약 목록 조회 오류' },
        { status: 500 }
      );
    }

    const total = count ?? 0;
    const total_pages = Math.ceil(total / limit);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        data: schedules || [],
        total,
        page,
        limit,
        total_pages,
      },
    });
  } catch (err) {
    console.error('List schedules error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '예약 목록 조회 오류' },
      { status: 500 }
    );
  }
}
