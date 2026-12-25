export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { extractMediaIds, updateMediaRefCounts } from '@/lib/media-refs';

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

    const { data: content } = await supabase.from('content').select('id, data').eq('id', id).eq('status', 'deleted').single();
    if (!content) {
      return NextResponse.json<ApiResponse>({ success: false, error: '항목을 찾을 수 없습니다.' }, { status: 404 });
    }

    const { error } = await supabase.from('content').delete().eq('id', id);
    if (error) {
      return NextResponse.json<ApiResponse>({ success: false, error: '영구 삭제 실패' }, { status: 500 });
    }

    // Decrement media refs
    const mediaIds = extractMediaIds(content.data as Record<string, unknown>);
    if (mediaIds.length > 0) {
      updateMediaRefCounts(mediaIds, []).catch(console.error);
    }

    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.PERMANENT_DELETE_CONTENT,
      target_type: 'content',
      target_id: id,
      ip_address: request.headers.get('x-forwarded-for') || 'unknown',
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '영구 삭제되었습니다.' });
  } catch (err) {
    console.error('Permanent delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
