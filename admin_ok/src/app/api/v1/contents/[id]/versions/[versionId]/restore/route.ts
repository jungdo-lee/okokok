export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { createVersionSnapshot } from '@/lib/versioning';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ id: string; versionId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 복원 권한이 없습니다.' }, { status: 403 });
    }

    const { id, versionId } = await context.params;
    const supabase = createAdminSupabaseClient();

    // Fetch the version to restore
    const { data: versionToRestore, error: versionError } = await supabase
      .from('content_version')
      .select('*')
      .eq('id', versionId)
      .eq('content_id', id)
      .single();

    if (versionError || !versionToRestore) {
      return NextResponse.json<ApiResponse>({ success: false, error: '복원할 버전을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Fetch current content state
    const { data: currentContent, error: contentError } = await supabase
      .from('content')
      .select('*, content_type:content_type_id(name)')
      .eq('id', id)
      .single();

    if (contentError || !currentContent) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Create safety snapshot before restoration
    await createVersionSnapshot({
      contentId: id,
      data: currentContent.data,
      status: currentContent.status,
      changeSummary: '복원 전 자동 저장',
      createdBy: user.id,
    });

    // Update content with version's data (keep current status)
    const { data: updated, error: updateError } = await supabase
      .from('content')
      .update({
        data: versionToRestore.data,
        updated_by: user.id,
      })
      .eq('id', id)
      .select('*, creator:created_by(name)')
      .single();

    if (updateError || !updated) {
      console.error('Content restore error:', updateError);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 복원 실패' }, { status: 500 });
    }

    // Create version snapshot for the restoration
    await createVersionSnapshot({
      contentId: id,
      data: versionToRestore.data,
      status: updated.status,
      changeSummary: `v${versionToRestore.version_number}에서 복원`,
      createdBy: user.id,
    });

    // Log activity
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const contentTypeName = (currentContent.content_type as { name: string } | null)?.name || '';

    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.RESTORE_VERSION,
      target_type: 'content',
      target_id: id,
      target_label: contentTypeName,
      before: { data: currentContent.data },
      after: { data: versionToRestore.data },
      details: { version_number: versionToRestore.version_number },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: updated, message: '버전이 복원되었습니다.' });
  } catch (err) {
    console.error('Version restore error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
