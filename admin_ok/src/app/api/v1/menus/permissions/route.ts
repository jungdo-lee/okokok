export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { RoleMenuAssignment } from '@/types/menu';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/menus/permissions'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한 관리 접근 권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();

    // Get all roles
    const { data: roles, error: rolesError } = await supabase
      .from('role')
      .select('*')
      .eq('is_active', true)
      .order('level', { ascending: false });

    if (rolesError) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할 조회 실패' }, { status: 500 });
    }

    // Get all role-menu mappings
    const { data: mappings, error: mappingsError } = await supabase
      .from('role_menu')
      .select('role_id, menu_id');

    if (mappingsError) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한 매핑 조회 실패' }, { status: 500 });
    }

    // Group by role_id
    const roleMenuMap: Record<string, string[]> = {};
    for (const role of roles || []) {
      roleMenuMap[role.id] = [];
    }
    for (const m of mappings || []) {
      if (roleMenuMap[m.role_id]) {
        roleMenuMap[m.role_id].push(m.menu_id);
      }
    }

    const assignments = Object.entries(roleMenuMap).map(([role_id, menu_ids]) => ({
      role_id,
      menu_ids,
    }));

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { roles, assignments },
    });
  } catch (err) {
    console.error('Menu permissions error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/menus/permissions'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한 관리 접근 권한이 없습니다.' }, { status: 403 });
    }

    const body: RoleMenuAssignment = await request.json();

    if (!body.role_id || !Array.isArray(body.menu_ids)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '잘못된 요청입니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Get existing mappings for before snapshot
    const { data: existingMappings } = await supabase
      .from('role_menu')
      .select('menu_id')
      .eq('role_id', body.role_id);
    const beforeMenuIds = (existingMappings || []).map((m: { menu_id: string }) => m.menu_id);

    // Get role name for target_label
    const { data: roleData } = await supabase.from('role').select('name').eq('id', body.role_id).single();

    // Delete existing mappings for this role
    const { error: deleteError } = await supabase
      .from('role_menu')
      .delete()
      .eq('role_id', body.role_id);

    if (deleteError) {
      console.error('Role menu delete error:', deleteError);
      return NextResponse.json<ApiResponse>({ success: false, error: '권한 업데이트 실패' }, { status: 500 });
    }

    // Insert new mappings
    if (body.menu_ids.length > 0) {
      const inserts = body.menu_ids.map((menu_id) => ({
        role_id: body.role_id,
        menu_id,
      }));

      const { error: insertError } = await supabase
        .from('role_menu')
        .insert(inserts);

      if (insertError) {
        console.error('Role menu insert error:', insertError);
        return NextResponse.json<ApiResponse>({ success: false, error: '권한 업데이트 실패' }, { status: 500 });
      }
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_ROLE_MENU,
      target_type: 'role',
      target_id: body.role_id,
      target_label: roleData?.name || body.role_id,
      before: { menu_ids: beforeMenuIds },
      after: { menu_ids: body.menu_ids },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '권한이 업데이트되었습니다.' });
  } catch (err) {
    console.error('Menu permissions update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
