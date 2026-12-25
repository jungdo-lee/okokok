export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { device_id, platform, locale, app_version, timezone } = body;

    if (!device_id || typeof device_id !== 'string') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'device_id is required' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Check if subscriber exists before upsert to determine is_new
    const { data: existingSubscriber } = await supabase
      .from('public_subscriber')
      .select('id')
      .eq('device_id', device_id)
      .single();

    const isNew = !existingSubscriber;

    // Upsert subscriber
    const { data: subscriber, error: upsertError } = await supabase
      .from('public_subscriber')
      .upsert(
        {
          device_id,
          platform: platform || null,
          locale: locale || null,
          app_version: app_version || null,
          timezone: timezone || null,
          last_active_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'device_id',
          ignoreDuplicates: false,
        }
      )
      .select('id')
      .single();

    if (upsertError) throw upsertError;

    // If new subscriber, create default preferences for all active content types
    if (isNew && subscriber) {
      const { data: contentTypes } = await supabase
        .from('content_type')
        .select('code')
        .eq('is_active', true);

      if (contentTypes && contentTypes.length > 0) {
        const preferences = contentTypes.map((ct) => ({
          subscriber_id: subscriber.id,
          content_type_code: ct.code,
          push_enabled: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }));

        await supabase.from('public_subscriber_preference').insert(preferences);
      }
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        subscriber_id: subscriber!.id,
        is_new: isNew,
      },
    });
  } catch (err) {
    console.error('Subscriber registration error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
