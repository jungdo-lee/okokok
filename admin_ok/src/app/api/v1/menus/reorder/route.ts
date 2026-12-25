export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { MenuReorderItem } from '@/types/menu';

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/menus'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 관리 권한이 없습니다.' }, { status: 403 });
    }

    const body: { items: MenuReorderItem[] } = await request.json();

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: '잘못된 요청입니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Update each menu's sort_order and parent_id
    for (const item of body.items) {
      const { error } = await supabase
        .from('menu')
        .update({
          parent_id: item.parent_id,
          sort_order: item.sort_order,
          updated_by: user.id,
        })
        .eq('id', item.id);

      if (error) {
        console.error('Menu reorder error:', error);
        return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 순서 변경 실패' }, { status: 500 });
      }
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.REORDER_MENU,
      target_type: 'menu',
      target_label: `${body.items.length}개 메뉴`,
      details: { count: body.items.length },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '메뉴 순서가 변경되었습니다.' });
  } catch (err) {
    console.error('Menu reorder error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
