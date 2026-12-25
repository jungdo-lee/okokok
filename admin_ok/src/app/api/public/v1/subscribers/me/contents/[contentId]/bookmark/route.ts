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

    // Check if row exists
    const { data: existing } = await supabase
      .from('public_user_content_state')
      .select('id')
      .eq('subscriber_id', subscriberId)
      .eq('content_id', contentId)
      .single();

    if (existing) {
      // Update existing row
      await supabase
        .from('public_user_content_state')
        .update({
          is_bookmarked: true,
          bookmarked_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('subscriber_id', subscriberId)
        .eq('content_id', contentId);
    } else {
      // Insert new row
      await supabase
        .from('public_user_content_state')
        .insert({
          subscriber_id: subscriberId,
          content_id: contentId,
          content_type_code,
          is_bookmarked: true,
          bookmarked_at: new Date().toISOString(),
        });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { is_bookmarked: true },
    });
  } catch (err) {
    console.error('Add bookmark error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ contentId: string }> }
) {
  try {
    const { contentId } = await params;

    // Resolve subscriber
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    const supabase = createAdminSupabaseClient();

    // Update existing row
    await supabase
      .from('public_user_content_state')
      .update({
        is_bookmarked: false,
        bookmarked_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq('subscriber_id', subscriberId)
      .eq('content_id', contentId);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { is_bookmarked: false },
    });
  } catch (err) {
    console.error('Remove bookmark error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
