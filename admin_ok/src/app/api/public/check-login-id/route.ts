export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';

interface CheckAvailabilityResponse {
  available: boolean;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const login_id = searchParams.get('login_id');

    if (!login_id) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Login ID is required',
        },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('admin')
      .select('id')
      .eq('login_id', login_id)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 is "not found" error, which is expected
      console.error('Check login_id error:', error);
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Failed to check login ID availability',
        },
        { status: 500 }
      );
    }

    return NextResponse.json<ApiResponse<CheckAvailabilityResponse>>({
      success: true,
      data: {
        available: !data,
      },
    });
  } catch (error) {
    console.error('Check login_id error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: 'An unexpected error occurred',
      },
      { status: 500 }
    );
  }
}
