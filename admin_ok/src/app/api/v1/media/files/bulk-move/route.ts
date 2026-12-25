export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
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
    const { ids, folder_id } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이동할 파일을 선택해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Verify target folder exists (if not moving to root)
    if (folder_id) {
      const { data: folder } = await supabase
        .from('media_folder')
        .select('id')
        .eq('id', folder_id)
        .single();

      if (!folder) {
        return NextResponse.json<ApiResponse>({ success: false, error: '대상 폴더를 찾을 수 없습니다.' }, { status: 404 });
      }
    }

    // Update folder_id for all specified files
    const { error } = await supabase
      .from('media_file')
      .update({ folder_id: folder_id || null })
      .in('id', ids);

    if (error) {
      console.error('Bulk move error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 이동 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      message: `${ids.length}개 파일이 이동되었습니다.`,
    });
  } catch (err) {
    console.error('Bulk move error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
