export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';

interface ApprovalCountResponse {
  count: number;
}

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/approvals'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 승인 권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();

    const { count, error } = await supabase
      .from('content')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'review_requested');

    if (error) {
      console.error('Approval count error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '승인 대기 건수 조회 실패' }, { status: 500 });
    }

    const response: ApprovalCountResponse = {
      count: count || 0,
    };

    return NextResponse.json<ApiResponse>({ success: true, data: response });
  } catch (err) {
    console.error('Approval count error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
