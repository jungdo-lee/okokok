export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { resolveSubscriberId } from '@/lib/public-api/subscriber';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ contentId: string }> }
) {
  try {
    const { contentId } = await params;

    // Resolve subscriber
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    // Parse body
    const body = await request.json();
    const { content_type_code } = body;

    if (!content_type_code) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'content_type_code is required.' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Upsert view record
    const { error: upsertError } = await supabase
      .from('public_user_content_state')
      .upsert(
        {
          subscriber_id: subscriberId,
          content_id: contentId,
          content_type_code,
          view_count: 1,
          viewed_at: new Date().toISOString(),
          last_viewed_at: new Date().toISOString(),
        },
        {
          onConflict: 'subscriber_id,content_id',
          ignoreDuplicates: false,
        }
      )
      .select()
      .single();

    if (upsertError) {
      // If error is because row exists, we need to increment
      const { data: existing } = await supabase
        .from('public_user_content_state')
        .select('view_count')
        .eq('subscriber_id', subscriberId)
        .eq('content_id', contentId)
        .single();

      if (existing) {
        await supabase
          .from('public_user_content_state')
          .update({
            view_count: (existing.view_count || 0) + 1,
            last_viewed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('subscriber_id', subscriberId)
          .eq('content_id', contentId);
      }
    }

    // Fetch current state
    const { data: state } = await supabase
      .from('public_user_content_state')
      .select('view_count, is_read, is_bookmarked')
      .eq('subscriber_id', subscriberId)
      .eq('content_id', contentId)
      .single();

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        view_count: state?.view_count || 1,
        is_read: state?.is_read || false,
        is_bookmarked: state?.is_bookmarked || false,
      },
    });
  } catch (err) {
    console.error('View content error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
