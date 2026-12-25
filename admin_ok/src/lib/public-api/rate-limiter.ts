import { createAdminSupabaseClient } from '@/lib/supabase/admin';

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter?: number;
}

export async function checkRateLimit(
  apiKeyId: string,
  limits: { perMinute: number; perDay: number }
): Promise<RateLimitResult> {
  const supabase = createAdminSupabaseClient();
  const now = new Date();

  // Minute window key: YYYY-MM-DD-HH-mm
  const minuteKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}-${String(now.getUTCHours()).padStart(2, '0')}-${String(now.getUTCMinutes()).padStart(2, '0')}`;

  // Day window key: YYYY-MM-DD
  const dayKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;

  // Atomic UPSERT for minute counter
  const { data: minuteCounter } = await supabase.rpc('upsert_rate_counter', {
    p_api_key_id: apiKeyId,
    p_window_type: 'MINUTE',
    p_window_key: minuteKey,
  });

  // Check if RPC doesn't exist, fall back to manual upsert
  let minuteCount = 0;
  if (minuteCounter !== null && minuteCounter !== undefined) {
    minuteCount = typeof minuteCounter === 'number' ? minuteCounter : 1;
  } else {
    // Fallback: manual upsert
    const { data: existing } = await supabase
      .from('api_key_rate_counter')
      .select('request_count')
      .eq('api_key_id', apiKeyId)
      .eq('window_type', 'MINUTE')
      .eq('window_key', minuteKey)
      .single();

    if (existing) {
      const newCount = existing.request_count + 1;
      await supabase
        .from('api_key_rate_counter')
        .update({ request_count: newCount })
        .eq('api_key_id', apiKeyId)
        .eq('window_type', 'MINUTE')
        .eq('window_key', minuteKey);
      minuteCount = newCount;
    } else {
      await supabase
        .from('api_key_rate_counter')
        .insert({
          api_key_id: apiKeyId,
          window_type: 'MINUTE',
          window_key: minuteKey,
          request_count: 1,
        });
      minuteCount = 1;
    }
  }

  // Check minute limit
  if (minuteCount > limits.perMinute) {
    const secondsUntilNextMinute = 60 - now.getUTCSeconds();
    return {
      allowed: false,
      remaining: 0,
      retryAfter: secondsUntilNextMinute,
    };
  }

  // Day counter (same pattern)
  const { data: dayExisting } = await supabase
    .from('api_key_rate_counter')
    .select('request_count')
    .eq('api_key_id', apiKeyId)
    .eq('window_type', 'DAY')
    .eq('window_key', dayKey)
    .single();

  let dayCount = 0;
  if (dayExisting) {
    dayCount = dayExisting.request_count + 1;
    await supabase
      .from('api_key_rate_counter')
      .update({ request_count: dayCount })
      .eq('api_key_id', apiKeyId)
      .eq('window_type', 'DAY')
      .eq('window_key', dayKey);
  } else {
    dayCount = 1;
    await supabase
      .from('api_key_rate_counter')
      .insert({
        api_key_id: apiKeyId,
        window_type: 'DAY',
        window_key: dayKey,
        request_count: 1,
      });
  }

  // Check day limit
  if (dayCount > limits.perDay) {
    // Calculate seconds until midnight UTC
    const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
    const retryAfter = Math.ceil((tomorrow.getTime() - now.getTime()) / 1000);
    return {
      allowed: false,
      remaining: 0,
      retryAfter,
    };
  }

  return {
    allowed: true,
    remaining: Math.min(limits.perMinute - minuteCount, limits.perDay - dayCount),
  };
}
