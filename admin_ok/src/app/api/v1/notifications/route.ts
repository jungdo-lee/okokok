export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const isRead = searchParams.get('is_read');
    const eventType = searchParams.get('event_type');

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('notification')
      .select('*', { count: 'exact' })
      .eq('recipient_id', user.id)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (isRead === 'true') query = query.eq('is_read', true);
    if (isRead === 'false') query = query.eq('is_read', false);
    if (eventType) query = query.eq('event_type', eventType);

    const { data, count, error } = await query;
    if (error) {
      return NextResponse.json<ApiResponse>({ success: false, error: '알림 조회 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { data: data || [], total: count || 0, page, limit, total_pages: Math.ceil((count || 0) / limit) },
    });
  } catch (err) {
    console.error('Notification list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
