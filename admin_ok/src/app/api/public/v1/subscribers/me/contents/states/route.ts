export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { resolveSubscriberId } from '@/lib/public-api/subscriber';

export async function POST(request: NextRequest) {
  try {
    // Resolve subscriber
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    // Parse body
    const body = await request.json();
    const { content_ids } = body;

    if (!Array.isArray(content_ids)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'content_ids must be an array.' },
        { status: 400 }
      );
    }

    if (content_ids.length > 50) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Maximum 50 content_ids allowed.' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Fetch all states
    const { data: states } = await supabase
      .from('public_user_content_state')
      .select('content_id, is_read, is_bookmarked, view_count')
      .eq('subscriber_id', subscriberId)
      .in('content_id', content_ids);

    // Build map
    const statesMap: Record<string, { is_read: boolean; is_bookmarked: boolean; view_count: number } | null> = {};

    content_ids.forEach((contentId) => {
      const state = states?.find((s) => s.content_id === contentId);
      statesMap[contentId] = state
        ? {
            is_read: state.is_read || false,
            is_bookmarked: state.is_bookmarked || false,
            view_count: state.view_count || 0,
          }
        : null;
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { states: statesMap },
    });
  } catch (err) {
    console.error('Get content states error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
