export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

interface ContentStats {
  type_name: string;
  content_type_id: string;
  draft: number;
  published: number;
  archived: number;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'all';

    const supabase = createAdminSupabaseClient();

    // Calculate date filter
    let dateFilter: Date | null = null;
    if (period !== 'all') {
      const now = new Date();
      switch (period) {
        case 'today':
          dateFilter = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }
    }

    // Get all content with type names
    const { data: contentData } = await supabase
      .from('content')
      .select('content_type_id, status, created_at');

    // Get content types
    const { data: contentTypes } = await supabase
      .from('content_type')
      .select('id, name');

    if (!contentData || !contentTypes) {
      return NextResponse.json<ApiResponse>({ success: false, error: '데이터 조회 실패' }, { status: 500 });
    }

    // Filter by date if needed
    const filteredContent = dateFilter
      ? contentData.filter(c => new Date(c.created_at) >= dateFilter)
      : contentData;

    // Group by content_type_id and status
    const statsMap = new Map<string, { draft: number; published: number; archived: number }>();

    filteredContent.forEach(content => {
      const typeId = content.content_type_id;
      if (!statsMap.has(typeId)) {
        statsMap.set(typeId, { draft: 0, published: 0, archived: 0 });
      }
      const stats = statsMap.get(typeId)!;
      if (content.status === 'draft') stats.draft++;
      else if (content.status === 'published') stats.published++;
      else if (content.status === 'archived') stats.archived++;
    });

    // Build result with type names
    const typeMap = new Map(contentTypes.map(t => [t.id, t.name]));
    const result: ContentStats[] = Array.from(statsMap.entries()).map(([typeId, stats]) => ({
      type_name: typeMap.get(typeId) || '알 수 없음',
      content_type_id: typeId,
      draft: stats.draft,
      published: stats.published,
      archived: stats.archived,
    }));

    return NextResponse.json<ApiResponse<ContentStats[]>>({ success: true, data: result });
  } catch (err) {
    console.error('Content stats error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
