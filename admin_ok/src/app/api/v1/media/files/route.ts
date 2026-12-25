export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';
import { PAGINATION } from '@/constants';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT))));
    const folder_id = searchParams.get('folder_id') || '';
    const mime_type = searchParams.get('mime_type') || '';
    const search = searchParams.get('search') || '';
    const tags = searchParams.get('tags') || '';
    const filter = searchParams.get('filter') || '';
    const sort = searchParams.get('sort') || 'date';
    const order = searchParams.get('order') || 'desc';

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const ascending = order === 'asc';

    // Determine sort column
    let sortColumn = 'created_at';
    switch (sort) {
      case 'name':
        sortColumn = 'original_name';
        break;
      case 'size':
        sortColumn = 'file_size';
        break;
      case 'type':
        sortColumn = 'mime_type';
        break;
      case 'date':
      default:
        sortColumn = 'created_at';
        break;
    }

    let query = supabase
      .from('media_file')
      .select('*, uploader:uploaded_by(name)', { count: 'exact' })
      .order(sortColumn, { ascending })
      .range(from, to);

    query = query.eq('is_deleted', false);

    // Folder filter
    if (folder_id) {
      query = query.eq('folder_id', folder_id);
    }

    // MIME type prefix filter
    if (mime_type) {
      query = query.ilike('mime_type', `${mime_type}%`);
    }

    // Search by original_name
    if (search) {
      query = query.ilike('original_name', `%${search}%`);
    }

    // Tags filter (comma-separated, match any)
    if (tags) {
      const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
      query = query.overlaps('tags', tagList);
    }

    // Special filters
    if (filter === 'unused') {
      query = query.eq('reference_count', 0);
    } else if (filter === 'large') {
      query = query.gte('file_size', 5 * 1024 * 1024); // 5MB+
    } else if (filter === 'recent') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      query = query.gte('created_at', weekAgo.toISOString());
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('File list error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 목록 조회 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        data: data || [],
        total: count || 0,
        page,
        limit,
        total_pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (err) {
    console.error('File list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
