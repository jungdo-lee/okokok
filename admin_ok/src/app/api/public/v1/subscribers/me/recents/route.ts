export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { resolveSubscriberId } from '@/lib/public-api/subscriber';

export async function GET(request: NextRequest) {
  try {
    // Resolve subscriber
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const content_type_code = searchParams.get('content_type_code') || null;

    const supabase = createAdminSupabaseClient();

    // Build query
    let query = supabase
      .from('public_user_content_state')
      .select('content_id, content_type_code, last_viewed_at, view_count, content:content_id(id, data, status)', { count: 'exact' })
      .eq('subscriber_id', subscriberId)
      .not('last_viewed_at', 'is', null)
      .order('last_viewed_at', { ascending: false });

    if (content_type_code) {
      query = query.eq('content_type_code', content_type_code);
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('Fetch recents error:', error);
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to fetch recent content' },
        { status: 500 }
      );
    }

    // Filter out items where content is null or not published
    const filteredData = (data || []).filter(
      (item) => item.content && (item.content as unknown as { status: string }).status === 'published'
    );

    const total = count || 0;
    const total_pages = Math.ceil(total / limit);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        data: filteredData,
        total,
        page,
        limit,
        total_pages,
      },
    });
  } catch (err) {
    console.error('Get recents error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
