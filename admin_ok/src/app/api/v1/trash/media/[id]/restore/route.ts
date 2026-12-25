export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { logActivity } from '@/lib/audit';
import { ActivityAction, RoleName } from '@/types';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data: file } = await supabase.from('media_file').select('id, deleted_by').eq('id', id).eq('is_deleted', true).single();
    if (!file) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 찾을 수 없습니다.' }, { status: 404 });
    }

    if (file.deleted_by !== user.id && user.role !== RoleName.SUPERADMIN) {
      return NextResponse.json<ApiResponse>({ success: false, error: '복원 권한이 없습니다.' }, { status: 403 });
    }

    const { error } = await supabase
      .from('media_file')
      .update({ is_deleted: false, deleted_at: null, deleted_by: null })
      .eq('id', id);

    if (error) {
      return NextResponse.json<ApiResponse>({ success: false, error: '복원 실패' }, { status: 500 });
    }

    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.RESTORE_MEDIA,
      target_type: 'media_file',
      target_id: id,
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '파일이 복원되었습니다.' });
  } catch (err) {
    console.error('Media restore error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
