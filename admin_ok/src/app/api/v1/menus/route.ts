export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';
import { Menu, MenuCreateInput } from '@/types/menu';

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
    const is_active = searchParams.get('is_active');

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('menu')
      .select('*', { count: 'exact' })
      .order('sort_order', { ascending: true })
      .range(from, to);

    if (search) {
      query = query.or(`name.ilike.%${search}%,path.ilike.%${search}%`);
    }
    if (is_active !== null && is_active !== undefined && is_active !== '') {
      query = query.eq('is_active', is_active === 'true');
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('Menu list error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 목록 조회 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        data: data as Menu[],
        total: count || 0,
        page,
        limit,
        total_pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (err) {
    console.error('Menu list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/menus'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 관리 권한이 없습니다.' }, { status: 403 });
    }

    const body: MenuCreateInput = await request.json();

    if (!body.name) {
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 이름을 입력해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    const { data: menu, error } = await supabase
      .from('menu')
      .insert({
        name: body.name,
        path: body.path || null,
        icon: body.icon || null,
        parent_id: body.parent_id || null,
        sort_order: body.sort_order ?? 0,
        is_active: body.is_active ?? true,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error('Menu create error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 생성 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_MENU,
      target_type: 'menu',
      target_id: menu.id,
      target_label: body.name,
      after: { name: body.name, path: body.path || null, icon: body.icon || null, parent_id: body.parent_id || null, sort_order: body.sort_order ?? 0, is_active: body.is_active ?? true },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: menu }, { status: 201 });
  } catch (err) {
    console.error('Menu create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
