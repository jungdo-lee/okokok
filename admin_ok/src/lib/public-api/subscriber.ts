import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';

/**
 * Resolve subscriber_id from X-Subscriber-Id header.
 * Returns null if header is missing or subscriber not found.
 */
export async function resolveSubscriberId(
  request: NextRequest
): Promise<{ subscriberId: string | null; errorResponse?: NextResponse }> {
  const subscriberId =
    request.headers.get('X-Subscriber-Id') ||
    request.headers.get('x-subscriber-id');

  if (!subscriberId) {
    return {
      subscriberId: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'X-Subscriber-Id header is required.' },
        { status: 401 }
      ),
    };
  }

  const supabase = createAdminSupabaseClient();
  const { data } = await supabase
    .from('public_subscriber')
    .select('id')
    .eq('id', subscriberId)
    .single();

  if (!data) {
    return {
      subscriberId: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Subscriber not found.' },
        { status: 404 }
      ),
    };
  }

  // Fire-and-forget: update last_active_at
  supabase
    .from('public_subscriber')
    .update({ last_active_at: new Date().toISOString() })
    .eq('id', subscriberId)
    .then(() => {});

  return { subscriberId };
}
