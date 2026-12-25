export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/trash'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();

    // Delete all trashed media storage files first
    const { data: mediaFiles } = await supabase.from('media_file').select('storage_path, thumbnail_url').eq('is_deleted', true);
    if (mediaFiles?.length) {
      const paths: string[] = [];
      for (const f of mediaFiles) {
        paths.push(f.storage_path);
        if (f.thumbnail_url) paths.push(`${f.storage_path}_thumb.webp`);
      }
      if (paths.length > 0) {
        await supabase.storage.from('media').remove(paths);
      }
    }

    // Delete all trashed content
    const { data: contentData } = await supabase.from('content').delete().eq('status', 'deleted').select('id');
    const contentDeleted = contentData?.length || 0;

    // Delete all trashed media
    const { data: mediaData } = await supabase.from('media_file').delete().eq('is_deleted', true).select('id');
    const mediaDeleted = mediaData?.length || 0;

    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.EMPTY_TRASH,
      target_type: 'trash',
      details: { content_deleted: contentDeleted, media_deleted: mediaDeleted },
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      message: `컨텐츠 ${contentDeleted}건, 미디어 ${mediaDeleted}건 영구 삭제 완료`,
      data: { content_deleted: contentDeleted, media_deleted: mediaDeleted },
    });
  } catch (err) {
    console.error('Empty trash error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
