export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const supabase = createAdminSupabaseClient();
    const { data, error } = await supabase
      .from('role')
      .select('*')
      .eq('id', params.id)
      .single();

    if (error || !data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할을 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch {
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/role'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();

    // Get existing role
    const { data: existingRole, error: fetchError } = await supabase
      .from('role')
      .select('*')
      .eq('id', params.id)
      .single();

    if (fetchError || !existingRole) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할을 찾을 수 없습니다.' }, { status: 404 });
    }

    const body = await request.json();
    const { name, code, description, level, is_active } = body;

    // Validate required fields
    if (!name) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할 이름은 필수입니다.' }, { status: 400 });
    }

    if (typeof level !== 'number') {
      return NextResponse.json<ApiResponse>({ success: false, error: '레벨은 숫자여야 합니다.' }, { status: 400 });
    }

    // Block code changes for system roles
    if (existingRole.is_system && code && code !== existingRole.code) {
      return NextResponse.json<ApiResponse>({ success: false, error: '시스템 역할의 코드는 변경할 수 없습니다.' }, { status: 400 });
    }

    // If code is being changed, check uniqueness
    if (code && code !== existingRole.code) {
      const { data: duplicateRole } = await supabase
        .from('role')
        .select('id')
        .eq('code', code)
        .neq('id', params.id)
        .single();

      if (duplicateRole) {
        return NextResponse.json<ApiResponse>({ success: false, error: '이미 존재하는 역할 코드입니다.' }, { status: 409 });
      }
    }

    // Update role
    const updateData: Record<string, unknown> = {
      name,
      description: description || null,
      level,
      is_active: is_active ?? existingRole.is_active,
    };

    // Only update code if not a system role
    if (!existingRole.is_system && code) {
      updateData.code = code;
    }

    const { data: updatedRole, error: updateError } = await supabase
      .from('role')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .single();

    if (updateError || !updatedRole) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할 수정에 실패했습니다.' }, { status: 500 });
    }

    // Log activity
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_ROLE,
      target_type: 'role',
      target_id: updatedRole.id,
      target_label: updatedRole.name,
      before: existingRole,
      after: updatedRole,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: updatedRole });
  } catch {
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/role'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();

    // Get existing role
    const { data: existingRole, error: fetchError } = await supabase
      .from('role')
      .select('*')
      .eq('id', params.id)
      .single();

    if (fetchError || !existingRole) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Check if it's a system role
    if (existingRole.is_system) {
      return NextResponse.json<ApiResponse>({ success: false, error: '시스템 역할은 삭제할 수 없습니다.' }, { status: 400 });
    }

    // Check if any admins are using this role
    const { count } = await supabase
      .from('admin')
      .select('id', { count: 'exact', head: true })
      .eq('role_id', params.id);

    if (count && count > 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: `${count}명의 관리자가 이 역할을 사용 중입니다. 먼저 역할을 변경해주세요.` }, { status: 400 });
    }

    // Delete role
    const { error: deleteError } = await supabase
      .from('role')
      .delete()
      .eq('id', params.id);

    if (deleteError) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할 삭제에 실패했습니다.' }, { status: 500 });
    }

    // Log activity
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.DELETE_ROLE,
      target_type: 'role',
      target_id: existingRole.id,
      target_label: existingRole.name,
      before: existingRole,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: null });
  } catch {
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
