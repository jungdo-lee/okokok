export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';
import { PAGINATION } from '@/constants';

interface ApprovalListItem {
  id: string;
  content_type_id: string;
  status: string;
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  content_type: {
    name: string;
    code: string;
  };
  creator: {
    name: string;
  };
}

interface ApprovalListResponse {
  data: ApprovalListItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/approvals'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 승인 권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT))));
    const content_type_id = searchParams.get('content_type_id') || '';

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('content')
      .select('*, content_type:content_type_id(name, code), creator:created_by(name)', { count: 'exact' })
      .eq('status', 'review_requested')
      .order('updated_at', { ascending: true })
      .range(from, to);

    if (content_type_id) {
      query = query.eq('content_type_id', content_type_id);
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('Approval list error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '승인 대기 목록 조회 실패' }, { status: 500 });
    }

    const response: ApprovalListResponse = {
      data: data || [],
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    };

    return NextResponse.json<ApiResponse>({ success: true, data: response });
  } catch (err) {
    console.error('Approval list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
