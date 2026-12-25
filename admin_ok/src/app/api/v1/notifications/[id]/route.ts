export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { error } = await supabase
      .from('notification')
      .delete()
      .eq('id', parseInt(id))
      .eq('recipient_id', user.id);

    if (error) {
      return NextResponse.json<ApiResponse>({ success: false, error: '알림 삭제 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({ success: true, message: '알림이 삭제되었습니다.' });
  } catch (err) {
    console.error('Notification delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
