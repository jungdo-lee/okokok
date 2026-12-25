export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { RoleName } from '@/types';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/trash'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || '20')));

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('media_file')
      .select('*, deleter:deleted_by(name), uploader:uploaded_by(name), folder:folder_id(name)', { count: 'exact' })
      .eq('is_deleted', true)
      .order('deleted_at', { ascending: false })
      .range(from, to);

    if (user.role !== RoleName.SUPERADMIN) {
      query = query.eq('deleted_by', user.id);
    }

    const { data, count, error } = await query;
    if (error) {
      return NextResponse.json<ApiResponse>({ success: false, error: '휴지통 조회 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { data: data || [], total: count || 0, page, limit, total_pages: Math.ceil((count || 0) / limit) },
    });
  } catch (err) {
    console.error('Trash media error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
