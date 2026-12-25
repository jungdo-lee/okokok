export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';
import { ContentCreateInput, ContentListResponse } from '@/types/content';
import { createVersionSnapshot } from '@/lib/versioning';
import { extractMediaIds, updateMediaRefCounts } from '@/lib/media-refs';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT))));
    const content_type_id = searchParams.get('content_type_id') || '';
    const status = searchParams.get('status') || '';
    const search = searchParams.get('search') || '';

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('content')
      .select('*, creator:created_by(name)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    query = query.neq('status', 'deleted');

    if (content_type_id) {
      query = query.eq('content_type_id', content_type_id);
    }
    if (status) {
      query = query.eq('status', status);
    }
    // Text search in JSONB data field
    if (search) {
      query = query.textSearch('data', search, { type: 'plain' });
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('Content list error:', error);
      // Fallback: if text search fails, try without it
      if (search) {
        let fallbackQuery = supabase
          .from('content')
          .select('*, creator:created_by(name)', { count: 'exact' })
          .order('created_at', { ascending: false })
          .range(from, to);

        fallbackQuery = fallbackQuery.neq('status', 'deleted');

        if (content_type_id) fallbackQuery = fallbackQuery.eq('content_type_id', content_type_id);
        if (status) fallbackQuery = fallbackQuery.eq('status', status);

        const { data: fbData, count: fbCount, error: fbError } = await fallbackQuery;
        if (fbError) {
          return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 조회 실패' }, { status: 500 });
        }

        const response: ContentListResponse = {
          data: fbData || [],
          total: fbCount || 0,
          page,
          limit,
          total_pages: Math.ceil((fbCount || 0) / limit),
        };
        return NextResponse.json<ApiResponse>({ success: true, data: response });
      }
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 조회 실패' }, { status: 500 });
    }

    const response: ContentListResponse = {
      data: data || [],
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    };

    return NextResponse.json<ApiResponse>({ success: true, data: response });
  } catch (err) {
    console.error('Content list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 관리 권한이 없습니다.' }, { status: 403 });
    }

    const body: ContentCreateInput = await request.json();

    if (!body.content_type_id || !body.data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '필수 항목을 입력해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Verify content type exists
    const { data: ct } = await supabase
      .from('content_type')
      .select('id, name')
      .eq('id', body.content_type_id)
      .single();

    if (!ct) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형을 찾을 수 없습니다.' }, { status: 404 });
    }

    const { data: created, error } = await supabase
      .from('content')
      .insert({
        content_type_id: body.content_type_id,
        status: body.status || 'draft',
        data: body.data,
        created_by: user.id,
        updated_by: user.id,
      })
      .select('*, creator:created_by(name)')
      .single();

    if (error) {
      console.error('Content create error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 생성 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_CONTENT,
      target_type: 'content',
      target_id: created.id,
      target_label: ct.name,
      after: { content_type_id: body.content_type_id, status: body.status || 'draft', data: body.data },
      details: { content_type: ct.name },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    // Create initial version snapshot
    createVersionSnapshot({
      contentId: created.id,
      data: body.data,
      status: body.status || 'draft',
      changeSummary: '최초 생성',
      createdBy: user.id,
    }).catch(console.error);

    // Update media reference counts (fire-and-forget)
    const mediaIds = extractMediaIds(body.data);
    if (mediaIds.length > 0) {
      updateMediaRefCounts([], mediaIds).catch(console.error);
    }

    return NextResponse.json<ApiResponse>({ success: true, data: created }, { status: 201 });
  } catch (err) {
    console.error('Content create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
