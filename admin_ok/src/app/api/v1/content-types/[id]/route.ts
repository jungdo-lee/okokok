export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { ContentTypeUpdateInput } from '@/types/content';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('content_type')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형을 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch (err) {
    console.error('Content type detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents/types'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형 수정 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body: ContentTypeUpdateInput = await request.json();
    const supabase = createAdminSupabaseClient();

    // Get current state for before snapshot
    const { data: currentCt } = await supabase
      .from('content_type')
      .select('name, code, description, is_active')
      .eq('id', id)
      .single();

    // If changing code, check uniqueness
    if (body.code) {
      const { data: existing } = await supabase
        .from('content_type')
        .select('id')
        .eq('code', body.code)
        .neq('id', id)
        .single();

      if (existing) {
        return NextResponse.json<ApiResponse>({ success: false, error: '이미 사용 중인 코드입니다.' }, { status: 409 });
      }
    }

    const updateData: Record<string, unknown> = { updated_by: user.id };
    if (body.name !== undefined) updateData.name = body.name;
    if (body.code !== undefined) updateData.code = body.code;
    if (body.description !== undefined) updateData.description = body.description || null;
    if (body.field_schema !== undefined) updateData.field_schema = body.field_schema;
    if (body.search_config !== undefined) updateData.search_config = body.search_config;
    if (body.is_active !== undefined) updateData.is_active = body.is_active;

    const { data: updated, error } = await supabase
      .from('content_type')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Content type update error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형 수정 실패' }, { status: 500 });
    }

    const afterSnapshot: Record<string, unknown> = {
      name: updated.name, code: updated.code, description: updated.description, is_active: updated.is_active,
    };

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_CONTENT_TYPE,
      target_type: 'content_type',
      target_id: id,
      target_label: updated.name,
      before: currentCt ? { name: currentCt.name, code: currentCt.code, description: currentCt.description, is_active: currentCt.is_active } : undefined,
      after: afterSnapshot,
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('Content type update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents/types'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형 삭제 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    // Check for existing content
    const { count } = await supabase
      .from('content')
      .select('id', { count: 'exact', head: true })
      .eq('content_type_id', id);

    if (count && count > 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: `이 유형에 ${count}개의 컨텐츠가 있습니다. 컨텐츠를 먼저 삭제해주세요.` },
        { status: 400 }
      );
    }

    const { data: ct } = await supabase
      .from('content_type')
      .select('name, code, description, is_active')
      .eq('id', id)
      .single();

    if (!ct) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형을 찾을 수 없습니다.' }, { status: 404 });
    }

    const { error } = await supabase.from('content_type').delete().eq('id', id);

    if (error) {
      console.error('Content type delete error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형 삭제 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.DELETE_CONTENT_TYPE,
      target_type: 'content_type',
      target_id: id,
      target_label: ct.name,
      before: { name: ct.name, code: ct.code, description: ct.description, is_active: ct.is_active },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '컨텐츠 유형이 삭제되었습니다.' });
  } catch (err) {
    console.error('Content type delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
