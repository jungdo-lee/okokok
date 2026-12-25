export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { ContentTypeCreateInput } from '@/types/content';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('content_type')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Content type list error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형 조회 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch (err) {
    console.error('Content type list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents/types'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형 관리 권한이 없습니다.' }, { status: 403 });
    }

    const body: ContentTypeCreateInput = await request.json();

    if (!body.name || !body.code) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이름과 코드를 입력해주세요.' }, { status: 400 });
    }

    if (!Array.isArray(body.field_schema) || body.field_schema.length === 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: '최소 1개 이상의 필드를 정의해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Check duplicate code
    const { data: existing } = await supabase
      .from('content_type')
      .select('id')
      .eq('code', body.code)
      .single();

    if (existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이미 사용 중인 코드입니다.' }, { status: 409 });
    }

    const { data: created, error } = await supabase
      .from('content_type')
      .insert({
        name: body.name,
        code: body.code,
        description: body.description || null,
        field_schema: body.field_schema,
        search_config: body.search_config || [],
        is_active: body.is_active ?? true,
        created_by: user.id,
        updated_by: user.id,
      })
      .select()
      .single();

    if (error) {
      console.error('Content type create error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형 생성 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_CONTENT_TYPE,
      target_type: 'content_type',
      target_id: created.id,
      target_label: body.name,
      after: { name: body.name, code: body.code, description: body.description || null, is_active: body.is_active ?? true },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: created }, { status: 201 });
  } catch (err) {
    console.error('Content type create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
