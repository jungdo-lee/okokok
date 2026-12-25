export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { MenuUpdateInput } from '@/types/menu';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data: menu, error } = await supabase
      .from('menu')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !menu) {
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴를 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data: menu });
  } catch (err) {
    console.error('Menu detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/menus'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 수정 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body: MenuUpdateInput = await request.json();
    const supabase = createAdminSupabaseClient();

    // Get current state for before snapshot
    const { data: currentMenu } = await supabase
      .from('menu')
      .select('name, path, icon, parent_id, sort_order, is_active')
      .eq('id', id)
      .single();

    const updateData: Record<string, unknown> = { updated_by: user.id };
    if (body.name !== undefined) updateData.name = body.name;
    if (body.path !== undefined) updateData.path = body.path || null;
    if (body.icon !== undefined) updateData.icon = body.icon || null;
    if (body.parent_id !== undefined) updateData.parent_id = body.parent_id || null;
    if (body.sort_order !== undefined) updateData.sort_order = body.sort_order;
    if (body.is_active !== undefined) updateData.is_active = body.is_active;

    const { data: updated, error } = await supabase
      .from('menu')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Menu update error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 수정 실패' }, { status: 500 });
    }

    const afterSnapshot: Record<string, unknown> = {
      name: updated.name, path: updated.path, icon: updated.icon,
      parent_id: updated.parent_id, sort_order: updated.sort_order, is_active: updated.is_active,
    };

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_MENU,
      target_type: 'menu',
      target_id: id,
      target_label: updated.name,
      before: currentMenu ? { name: currentMenu.name, path: currentMenu.path, icon: currentMenu.icon, parent_id: currentMenu.parent_id, sort_order: currentMenu.sort_order, is_active: currentMenu.is_active } : undefined,
      after: afterSnapshot,
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('Menu update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/menus'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 삭제 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    // Check for child menus
    const { data: children } = await supabase
      .from('menu')
      .select('id')
      .eq('parent_id', id);

    if (children && children.length > 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '하위 메뉴가 있는 메뉴는 삭제할 수 없습니다. 하위 메뉴를 먼저 삭제해주세요.' },
        { status: 400 }
      );
    }

    // Get menu info for logging
    const { data: menu } = await supabase
      .from('menu')
      .select('name, path, icon, parent_id, sort_order, is_active')
      .eq('id', id)
      .single();

    if (!menu) {
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴를 찾을 수 없습니다.' }, { status: 404 });
    }

    const { error } = await supabase.from('menu').delete().eq('id', id);

    if (error) {
      console.error('Menu delete error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 삭제 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.DELETE_MENU,
      target_type: 'menu',
      target_id: id,
      target_label: menu.name,
      before: { name: menu.name, path: menu.path, icon: menu.icon, parent_id: menu.parent_id, sort_order: menu.sort_order, is_active: menu.is_active },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '메뉴가 삭제되었습니다.' });
  } catch (err) {
    console.error('Menu delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
