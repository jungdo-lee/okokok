import { createAdminSupabaseClient } from '@/lib/supabase/admin';

interface UsageLogParams {
  apiKeyId: string;
  endpoint: string;
  method: string;
  statusCode: number;
  responseTimeMs?: number;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Fire-and-forget INSERT into api_key_usage_log.
 */
export function logApiUsage(params: UsageLogParams): void {
  try {
    const supabase = createAdminSupabaseClient();

    void supabase
      .from('api_key_usage_log')
      .insert({
        api_key_id: params.apiKeyId,
        endpoint: params.endpoint,
        method: params.method,
        status_code: params.statusCode,
        response_time_ms: params.responseTimeMs || null,
        ip_address: params.ipAddress || null,
        user_agent: params.userAgent || null,
      })
      .then(({ error }) => {
        if (error) console.error('Failed to log API usage:', error.message);
      });
  } catch (err) {
    console.error('Failed to log API usage:', err);
  }
}
