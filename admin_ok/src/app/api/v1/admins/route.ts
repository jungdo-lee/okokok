export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { canAssignRole } from '@/lib/permissions';
import { logActivity } from '@/lib/audit';
import { ActivityAction, RoleName } from '@/types';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';
import { AdminListResponse, Admin, AdminCreateInput } from '@/types/admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT))));
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const role_id = searchParams.get('role_id') || '';
    const sort_by = searchParams.get('sort_by') || 'created_at';
    const sort_order = searchParams.get('sort_order') === 'asc' ? true : false;

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('admin')
      .select('*, role:role_id(id, name, description, level)', { count: 'exact' })
      .order(sort_by, { ascending: sort_order })
      .range(from, to);

    if (search) {
      query = query.or(`login_id.ilike.%${search}%,name.ilike.%${search}%,email.ilike.%${search}%`);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (role_id) {
      query = query.eq('role_id', role_id);
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('Admin list error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자 목록 조회 실패' }, { status: 500 });
    }

    // Remove password_hash from response
    const admins = (data || []).map(({ password_hash: _, ...rest }: Admin & { password_hash: string }) => rest);

    const response: AdminListResponse = {
      data: admins as Admin[],
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    };

    return NextResponse.json<ApiResponse<AdminListResponse>>({ success: true, data: response });
  } catch (err) {
    console.error('Admin list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/admin'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자 생성 권한이 없습니다.' }, { status: 403 });
    }

    const body: AdminCreateInput = await request.json();

    if (!body.login_id || !body.password || !body.name || !body.role_id) {
      return NextResponse.json<ApiResponse>({ success: false, error: '필수 항목을 입력해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Check target role level
    const { data: targetRole } = await supabase.from('role').select('name').eq('id', body.role_id).single();
    if (targetRole && !canAssignRole(user.role as RoleName, targetRole.name as RoleName)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '해당 역할을 부여할 권한이 없습니다.' }, { status: 403 });
    }

    // Check duplicate login_id
    const { data: existing } = await supabase.from('admin').select('id').eq('login_id', body.login_id).single();
    if (existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이미 사용 중인 아이디입니다.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(body.password);

    const { data: newAdmin, error } = await supabase
      .from('admin')
      .insert({
        login_id: body.login_id,
        password_hash: passwordHash,
        name: body.name,
        email: body.email || null,
        phone: body.phone || null,
        role_id: body.role_id,
        memo: body.memo || null,
        created_by: user.id,
        updated_by: user.id,
      })
      .select('*, role:role_id(id, name, description, level)')
      .single();

    if (error) {
      console.error('Admin create error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '관리자 생성 실패' }, { status: 500 });
    }

    const { password_hash: _, ...adminWithoutPassword } = newAdmin as Admin & { password_hash: string };

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_ADMIN,
      target_type: 'admin',
      target_id: newAdmin.id,
      target_label: body.name,
      after: { login_id: body.login_id, name: body.name, email: body.email || null, phone: body.phone || null, role_id: body.role_id },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: adminWithoutPassword }, { status: 201 });
  } catch (err) {
    console.error('Admin create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
