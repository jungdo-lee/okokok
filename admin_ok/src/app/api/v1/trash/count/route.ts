export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';
import { RoleName } from '@/types';

export async function GET(_request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const supabase = createAdminSupabaseClient();

    let contentQuery = supabase.from('content').select('id', { count: 'exact', head: true }).eq('status', 'deleted');
    let mediaQuery = supabase.from('media_file').select('id', { count: 'exact', head: true }).eq('is_deleted', true);

    if (user.role !== RoleName.SUPERADMIN) {
      contentQuery = contentQuery.eq('deleted_by', user.id);
      mediaQuery = mediaQuery.eq('deleted_by', user.id);
    }

    const [contentResult, mediaResult] = await Promise.all([contentQuery, mediaQuery]);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { contents: contentResult.count || 0, media: mediaResult.count || 0 },
    });
  } catch (err) {
    console.error('Trash count error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
