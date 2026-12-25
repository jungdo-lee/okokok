export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';
import { LoginLogListResponse } from '@/types/admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT))));
    const login_id = searchParams.get('login_id') || '';
    const status = searchParams.get('status') || '';
    const start_date = searchParams.get('start_date') || '';
    const end_date = searchParams.get('end_date') || '';

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('admin_login_log')
      .select('*, admin:admin_id(name)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (login_id) {
      query = query.ilike('login_id', `%${login_id}%`);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (start_date) {
      query = query.gte('created_at', start_date);
    }
    if (end_date) {
      query = query.lte('created_at', `${end_date}T23:59:59.999Z`);
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('Login log error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '로그인 이력 조회 실패' }, { status: 500 });
    }

    const response: LoginLogListResponse = {
      data: data || [],
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    };

    return NextResponse.json<ApiResponse<LoginLogListResponse>>({ success: true, data: response });
  } catch (err) {
    console.error('Login log error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
