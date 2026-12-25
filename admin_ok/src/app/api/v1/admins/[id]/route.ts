export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { canModifyAdmin, canAssignRole } from '@/lib/permissions';
import { logActivity } from '@/lib/audit';
import { ActivityAction, RoleName } from '@/types';
import { ApiResponse } from '@/types/auth';
import { Admin, AdminUpdateInput } from '@/types/admin';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data: admin, error } = await supabase
      .from('admin')
      .select('*, role:role_id(id, name, description, level)')
      .eq('id', id)
      .single();

    if (error || !admin) {
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자를 찾을 수 없습니다.' }, { status: 404 });
    }

    const { password_hash: _, ...adminWithoutPassword } = admin as Admin & { password_hash: string };
    return NextResponse.json<ApiResponse>({ success: true, data: adminWithoutPassword });
  } catch (err) {
    console.error('Admin detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/admin'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자 수정 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body: AdminUpdateInput = await request.json();
    const supabase = createAdminSupabaseClient();

    // Get target admin's current state (also used for before snapshot)
    const { data: targetAdmin } = await supabase
      .from('admin')
      .select('*, role:role_id(name)')
      .eq('id', id)
      .single();

    if (!targetAdmin) {
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자를 찾을 수 없습니다.' }, { status: 404 });
    }

    if (!canModifyAdmin(user.role as RoleName, targetAdmin.role.name as RoleName)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '해당 관리자를 수정할 권한이 없습니다.' }, { status: 403 });
    }

    const beforeSnapshot: Record<string, unknown> = {
      name: targetAdmin.name, email: targetAdmin.email, phone: targetAdmin.phone,
      role_id: targetAdmin.role_id, status: targetAdmin.status, memo: targetAdmin.memo,
    };

    // If changing role, check permission
    if (body.role_id && body.role_id !== targetAdmin.role_id) {
      const { data: newRole } = await supabase.from('role').select('name').eq('id', body.role_id).single();
      if (newRole && !canAssignRole(user.role as RoleName, newRole.name as RoleName)) {
        return NextResponse.json<ApiResponse>({ success: false, error: '해당 역할을 부여할 권한이 없습니다.' }, { status: 403 });
      }
    }

    const updateData: Record<string, unknown> = { updated_by: user.id };
    if (body.name !== undefined) updateData.name = body.name;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.role_id !== undefined) updateData.role_id = body.role_id;
    if (body.memo !== undefined) updateData.memo = body.memo;
    if (body.status !== undefined) {
      updateData.status = body.status;
      if (body.status === 'active') {
        updateData.failed_login_count = 0;
        updateData.locked_at = null;
      }
    }
    if (body.password) {
      updateData.password_hash = await hashPassword(body.password);
    }

    const { data: updated, error } = await supabase
      .from('admin')
      .update(updateData)
      .eq('id', id)
      .select('*, role:role_id(id, name, description, level)')
      .single();

    if (error) {
      console.error('Admin update error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자 수정 실패' }, { status: 500 });
    }

    const { password_hash: _, ...adminWithoutPassword } = updated as Admin & { password_hash: string };

    const afterSnapshot: Record<string, unknown> = {
      name: updated.name, email: updated.email, phone: updated.phone,
      role_id: updated.role_id, status: updated.status, memo: updated.memo,
    };

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_ADMIN,
      target_type: 'admin',
      target_id: id,
      target_label: updated.name,
      before: beforeSnapshot,
      after: afterSnapshot,
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: adminWithoutPassword });
  } catch (err) {
    console.error('Admin update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/admin'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자 삭제 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;

    if (id === user.id) {
      return NextResponse.json<ApiResponse>({ success: false, error: '자기 자신은 삭제할 수 없습니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    const { data: targetAdmin } = await supabase
      .from('admin')
      .select('login_id, name, email, phone, role_id, status, memo, role:role_id(name)')
      .eq('id', id)
      .single();

    if (!targetAdmin) {
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자를 찾을 수 없습니다.' }, { status: 404 });
    }

    const { error } = await supabase.from('admin').delete().eq('id', id);

    if (error) {
      console.error('Admin delete error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자 삭제 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.DELETE_ADMIN,
      target_type: 'admin',
      target_id: id,
      target_label: targetAdmin.name,
      before: { login_id: targetAdmin.login_id, name: targetAdmin.name, email: targetAdmin.email, phone: targetAdmin.phone, role_id: targetAdmin.role_id, status: targetAdmin.status },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '관리자가 삭제되었습니다.' });
  } catch (err) {
    console.error('Admin delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
