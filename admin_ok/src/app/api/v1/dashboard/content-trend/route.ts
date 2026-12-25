export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

interface ContentTrend {
  date: string;
  created: number;
  published: number;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const supabase = createAdminSupabaseClient();

    // Calculate start date
    const now = new Date();
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    startDate.setHours(0, 0, 0, 0);

    // Fetch content data
    const { data: contentData } = await supabase
      .from('content')
      .select('created_at, status')
      .gte('created_at', startDate.toISOString());

    if (!contentData) {
      return NextResponse.json<ApiResponse>({ success: false, error: '데이터 조회 실패' }, { status: 500 });
    }

    // Group by date
    const trendMap = new Map<string, { created: number; published: number }>();

    // Initialize all dates in range
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      trendMap.set(dateStr, { created: 0, published: 0 });
    }

    // Count content by date
    contentData.forEach(content => {
      const dateStr = content.created_at.split('T')[0];
      if (trendMap.has(dateStr)) {
        const trend = trendMap.get(dateStr)!;
        trend.created++;
        if (content.status === 'published') {
          trend.published++;
        }
      }
    });

    // Convert to array and sort by date
    const result: ContentTrend[] = Array.from(trendMap.entries())
      .map(([date, counts]) => ({
        date,
        created: counts.created,
        published: counts.published,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json<ApiResponse<ContentTrend[]>>({ success: true, data: result });
  } catch (err) {
    console.error('Content trend error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
