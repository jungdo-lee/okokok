export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { resolveSubscriberId } from '@/lib/public-api/subscriber';

export async function GET(request: NextRequest) {
  try {
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    const supabase = createAdminSupabaseClient();

    const { data: preferences, error } = await supabase
      .from('public_subscriber_preference')
      .select('content_type_code, push_enabled')
      .eq('subscriber_id', subscriberId!);

    if (error) throw error;

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        preferences: preferences || [],
      },
    });
  } catch (err) {
    console.error('Get preferences error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const { preferences } = body;

    if (!Array.isArray(preferences)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'preferences array is required' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Validate and prepare upsert data
    const upsertData = preferences
      .filter(
        (pref) =>
          pref.content_type_code &&
          typeof pref.content_type_code === 'string' &&
          typeof pref.push_enabled === 'boolean'
      )
      .map((pref) => ({
        subscriber_id: subscriberId!,
        content_type_code: pref.content_type_code,
        push_enabled: pref.push_enabled,
        updated_at: new Date().toISOString(),
      }));

    if (upsertData.length === 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'No valid preferences provided' },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('public_subscriber_preference')
      .upsert(upsertData, {
        onConflict: 'subscriber_id,content_type_code',
        ignoreDuplicates: false,
      });

    if (error) throw error;

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        updated: upsertData.length,
      },
    });
  } catch (err) {
    console.error('Update preferences error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
