export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { sendNotification } from '@/lib/notification/service';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('media_file')
      .select('*, uploader:uploaded_by(name)')
      .eq('id', id)
      .single();

    if (error || !data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch (err) {
    console.error('File detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const supabase = createAdminSupabaseClient();

    // Get current file for before snapshot
    const { data: currentFile } = await supabase
      .from('media_file')
      .select('alt_text, tags, folder_id')
      .eq('id', id)
      .single();

    if (!currentFile) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 찾을 수 없습니다.' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (body.alt_text !== undefined) updateData.alt_text = body.alt_text;
    if (body.tags !== undefined) updateData.tags = body.tags;
    if (body.folder_id !== undefined) updateData.folder_id = body.folder_id || null;

    const { data: updated, error } = await supabase
      .from('media_file')
      .update(updateData)
      .eq('id', id)
      .select('*, uploader:uploaded_by(name)')
      .single();

    if (error) {
      console.error('File update error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 정보 수정 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('File update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    // Get file info
    const { data: file } = await supabase
      .from('media_file')
      .select('*')
      .eq('id', id)
      .single();

    if (!file) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Soft delete: update is_deleted flag
    const { error } = await supabase
      .from('media_file')
      .update({
        is_deleted: true,
        deleted_at: new Date().toISOString(),
        deleted_by: user.id,
      })
      .eq('id', id);

    if (error) {
      console.error('File soft delete error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 삭제 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.SOFT_DELETE_MEDIA,
      target_type: 'media_file',
      target_id: id,
      target_label: file.original_name,
      before: {
        original_name: file.original_name,
        storage_path: file.storage_path,
        mime_type: file.mime_type,
        file_size: file.file_size,
        reference_count: file.reference_count,
      },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    // Send notification if uploader is different from deleter
    if (file.uploaded_by && file.uploaded_by !== user.id) {
      sendNotification({
        event_type: 'MEDIA_DELETED',
        title: `"${file.original_name}" 삭제됨`,
        body: `${user.name}님이 파일을 휴지통으로 이동했습니다.`,
        link: '/trash',
        metadata: { media_id: id, owner_id: file.uploaded_by },
        actor_id: user.id,
      }).catch(console.error);
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      message: '파일이 휴지통으로 이동되었습니다.',
    });
  } catch (err) {
    console.error('File soft delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
