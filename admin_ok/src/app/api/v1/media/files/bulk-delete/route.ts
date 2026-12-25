export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const body = await request.json();
    const { ids } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: '삭제할 파일을 선택해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const userAgent = request.headers.get('user-agent') || undefined;

    // Get all files info
    const { data: files, error: fetchError } = await supabase
      .from('media_file')
      .select('*')
      .in('id', ids);

    if (fetchError || !files) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 정보 조회 실패' }, { status: 500 });
    }

    // Collect storage paths to delete
    const storagePaths: string[] = [];
    for (const file of files) {
      storagePaths.push(file.storage_path);
      if (file.thumbnail_url) {
        storagePaths.push(`${file.storage_path}_thumb.webp`);
      }
    }

    // Delete from storage
    if (storagePaths.length > 0) {
      await supabase.storage.from('media').remove(storagePaths);
    }

    // Delete from DB
    const { error: deleteError } = await supabase
      .from('media_file')
      .delete()
      .in('id', ids);

    if (deleteError) {
      console.error('Bulk delete error:', deleteError);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 일괄 삭제 실패' }, { status: 500 });
    }

    // Log activity for each file
    for (const file of files) {
      await logActivity({
        admin_id: user.id,
        admin_name: user.name,
        action: ActivityAction.DELETE_MEDIA,
        target_type: 'media_file',
        target_id: file.id,
        target_label: file.original_name,
        before: {
          original_name: file.original_name,
          storage_path: file.storage_path,
          mime_type: file.mime_type,
          file_size: file.file_size,
        },
        ip_address: ip,
        user_agent: userAgent,
      });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      message: `${files.length}개 파일이 삭제되었습니다.`,
    });
  } catch (err) {
    console.error('Bulk delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
