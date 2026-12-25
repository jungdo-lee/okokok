export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/scheduler'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { id } = params;
    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('scheduler_execution')
      .select('*, job:scheduler_job(name, job_type)')
      .eq('id', parseInt(id, 10))
      .single();

    if (error || !data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '실행 기록을 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch (err) {
    console.error('Scheduler execution detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
