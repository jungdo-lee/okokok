export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

export async function GET(_request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Total subscribers
    const { count: totalSubscribers } = await supabase
      .from('public_subscriber')
      .select('*', { count: 'exact', head: true });

    // Active tokens
    const { count: activeTokens } = await supabase
      .from('public_subscriber_token')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    // Today's deliveries
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const { count: todaySent } = await supabase
      .from('notification_delivery_log')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'SENT')
      .gte('created_at', todayStart.toISOString());

    const { count: todayFailed } = await supabase
      .from('notification_delivery_log')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'FAILED')
      .gte('created_at', todayStart.toISOString());

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        total_subscribers: totalSubscribers || 0,
        active_tokens: activeTokens || 0,
        today_sent: todaySent || 0,
        today_failed: todayFailed || 0,
      },
    });
  } catch (err) {
    console.error('Notification stats error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
