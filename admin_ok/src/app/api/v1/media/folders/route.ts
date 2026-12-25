export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('media_folder')
      .select('*')
      .order('path', { ascending: true });

    if (error) {
      console.error('Folder list error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더 목록 조회 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch (err) {
    console.error('Folder list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const body = await request.json();
    const { name, parent_id } = body;

    if (!name || !name.trim()) {
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더 이름을 입력해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();
    let path = `/${name.trim()}`;
    let depth = 1;

    if (parent_id) {
      const { data: parent, error: parentError } = await supabase
        .from('media_folder')
        .select('path')
        .eq('id', parent_id)
        .single();

      if (parentError || !parent) {
        return NextResponse.json<ApiResponse>({ success: false, error: '상위 폴더를 찾을 수 없습니다.' }, { status: 404 });
      }

      path = `${parent.path}/${name.trim()}`;
      depth = parent.path.split('/').filter(Boolean).length + 1;
    }

    // Validate max depth of 3 levels
    if (depth > 3) {
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더 깊이는 최대 3단계까지 가능합니다.' }, { status: 400 });
    }

    // Validate unique path
    const { data: existing } = await supabase
      .from('media_folder')
      .select('id')
      .eq('path', path)
      .single();

    if (existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '동일한 경로의 폴더가 이미 존재합니다.' }, { status: 409 });
    }

    const { data: created, error } = await supabase
      .from('media_folder')
      .insert({
        name: name.trim(),
        parent_id: parent_id || null,
        path,
        created_by: user.id,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Folder create error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더 생성 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_FOLDER,
      target_type: 'media_folder',
      target_id: created.id,
      target_label: name.trim(),
      after: { name: name.trim(), path, parent_id: parent_id || null },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: created }, { status: 201 });
  } catch (err) {
    console.error('Folder create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
