export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/trash'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '영구 삭제 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data: file } = await supabase.from('media_file').select('id, storage_path, thumbnail_url').eq('id', id).eq('is_deleted', true).single();
    if (!file) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Delete from storage
    const filesToRemove = [file.storage_path];
    if (file.thumbnail_url) filesToRemove.push(`${file.storage_path}_thumb.webp`);
    await supabase.storage.from('media').remove(filesToRemove);

    const { error } = await supabase.from('media_file').delete().eq('id', id);
    if (error) {
      return NextResponse.json<ApiResponse>({ success: false, error: '영구 삭제 실패' }, { status: 500 });
    }

    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.PERMANENT_DELETE_MEDIA,
      target_type: 'media_file',
      target_id: id,
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '영구 삭제되었습니다.' });
  } catch (err) {
    console.error('Media permanent delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
