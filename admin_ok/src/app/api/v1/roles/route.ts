export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const supabase = createAdminSupabaseClient();
    const { data, error } = await supabase
      .from('role')
      .select('*')
      .order('level', { ascending: false });

    if (error) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할 목록 조회 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch {
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/role'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, code, description, level } = body;

    if (!name || !code) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할 이름과 코드는 필수입니다.' }, { status: 400 });
    }

    if (typeof level !== 'number') {
      return NextResponse.json<ApiResponse>({ success: false, error: '레벨은 숫자여야 합니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Check code uniqueness
    const { data: existingRole } = await supabase
      .from('role')
      .select('id')
      .eq('code', code)
      .single();

    if (existingRole) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이미 존재하는 역할 코드입니다.' }, { status: 409 });
    }

    // Insert role
    const { data: newRole, error: insertError } = await supabase
      .from('role')
      .insert({
        name,
        code,
        description: description || null,
        level,
        is_active: true,
        is_system: false,
      })
      .select()
      .single();

    if (insertError || !newRole) {
      return NextResponse.json<ApiResponse>({ success: false, error: '역할 생성에 실패했습니다.' }, { status: 500 });
    }

    // Log activity
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_ROLE,
      target_type: 'role',
      target_id: newRole.id,
      target_label: newRole.name,
      after: newRole,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: newRole }, { status: 201 });
  } catch {
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
