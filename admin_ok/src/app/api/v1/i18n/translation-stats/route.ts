export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

interface LocaleStats {
  locale: string;
  total: number;
  draft: number;
  complete: number;
  needs_update: number;
}

interface TranslationStats {
  total_published_contents: number;
  locales: LocaleStats[];
}

export async function GET(_request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const supabase = createAdminSupabaseClient();

    // Get total published content count
    const { count: totalPublished } = await supabase
      .from('content')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published');

    // Get all locales with their translation counts by status
    const { data: locales, error } = await supabase
      .from('content_locale')
      .select('locale, translation_status');

    if (error) {
      console.error('Translation stats error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '통계를 불러오지 못했습니다.' }, { status: 500 });
    }

    // Aggregate by locale and status
    const localeMap = new Map<string, { draft: number; complete: number; needs_update: number }>();

    for (const item of locales || []) {
      if (!localeMap.has(item.locale)) {
        localeMap.set(item.locale, { draft: 0, complete: 0, needs_update: 0 });
      }
      const stats = localeMap.get(item.locale)!;
      if (item.translation_status === 'DRAFT') stats.draft++;
      else if (item.translation_status === 'COMPLETE') stats.complete++;
      else if (item.translation_status === 'NEEDS_UPDATE') stats.needs_update++;
    }

    const localeStats: LocaleStats[] = Array.from(localeMap.entries()).map(([locale, stats]) => ({
      locale,
      total: stats.draft + stats.complete + stats.needs_update,
      draft: stats.draft,
      complete: stats.complete,
      needs_update: stats.needs_update,
    }));

    const result: TranslationStats = {
      total_published_contents: totalPublished || 0,
      locales: localeStats.sort((a, b) => a.locale.localeCompare(b.locale)),
    };

    return NextResponse.json<ApiResponse<TranslationStats>>({ success: true, data: result });
  } catch (err) {
    console.error('Translation stats error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
