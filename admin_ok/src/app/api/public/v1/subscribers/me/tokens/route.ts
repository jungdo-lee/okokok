export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { resolveSubscriberId } from '@/lib/public-api/subscriber';

export async function PUT(request: NextRequest) {
  try {
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const { token, token_type, device_name } = body;

    if (!token || typeof token !== 'string') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'token is required' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    const { data: tokenData, error } = await supabase
      .from('public_subscriber_token')
      .upsert(
        {
          subscriber_id: subscriberId!,
          token,
          token_type: token_type || 'EXPO_PUSH',
          device_name: device_name || null,
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'subscriber_id,token',
          ignoreDuplicates: false,
        }
      )
      .select('id')
      .single();

    if (error) throw error;

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        token_id: tokenData!.id,
      },
    });
  } catch (err) {
    console.error('Register token error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { subscriberId, errorResponse } = await resolveSubscriberId(request);
    if (errorResponse) return errorResponse;

    const body = await request.json();
    const { token } = body;

    if (!token || typeof token !== 'string') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'token is required' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    const { error } = await supabase
      .from('public_subscriber_token')
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq('subscriber_id', subscriberId!)
      .eq('token', token);

    if (error) throw error;

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        deactivated: true,
      },
    });
  } catch (err) {
    console.error('Deactivate token error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
