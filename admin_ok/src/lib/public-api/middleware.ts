import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { hashApiKey } from '@/lib/api-key';
import type { ApiKey, PublicApiContext } from '@/types/api-key';

interface AuthResult {
  context: PublicApiContext;
  errorResponse?: NextResponse;
}

export async function authenticatePublicApi(request: NextRequest): Promise<AuthResult> {
  const supabase = createAdminSupabaseClient();
  const apiKeyHeader = request.headers.get('X-Api-Key') || request.headers.get('x-api-key');

  // Check if API key is required
  const { data: requireConfig } = await supabase
    .from('system_config')
    .select('config_value')
    .eq('config_key', 'api.require_api_key')
    .single();

  const requireApiKey = requireConfig?.config_value === true || requireConfig?.config_value === 'true';

  if (!apiKeyHeader) {
    if (requireApiKey) {
      return {
        context: { apiKey: null, isAuthenticated: false, isTestMode: false },
        errorResponse: NextResponse.json({ error: 'API key is required. Provide X-Api-Key header.' }, { status: 401 }),
      };
    }
    // Anonymous access allowed
    return {
      context: { apiKey: null, isAuthenticated: false, isTestMode: false },
    };
  }

  // Hash the provided key and look up
  const keyHash = hashApiKey(apiKeyHeader);

  const { data: apiKey } = await supabase
    .from('api_key')
    .select('*')
    .or(`key_hash.eq.${keyHash},and(previous_key_hash.eq.${keyHash},rotation_grace_until.gt.${new Date().toISOString()})`)
    .single();

  if (!apiKey) {
    return {
      context: { apiKey: null, isAuthenticated: false, isTestMode: false },
      errorResponse: NextResponse.json({ error: 'Invalid API key.' }, { status: 401 }),
    };
  }

  // Check if active
  if (!apiKey.is_active) {
    return {
      context: { apiKey: null, isAuthenticated: false, isTestMode: false },
      errorResponse: NextResponse.json({ error: 'API key is inactive.' }, { status: 403 }),
    };
  }

  // Check expiration
  if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) {
    return {
      context: { apiKey: null, isAuthenticated: false, isTestMode: false },
      errorResponse: NextResponse.json({ error: 'API key has expired.' }, { status: 403 }),
    };
  }

  // Fire-and-forget: update last_used_at and total_requests
  supabase
    .from('api_key')
    .update({
      last_used_at: new Date().toISOString(),
      total_requests: (apiKey.total_requests || 0) + 1,
    })
    .eq('id', apiKey.id)
    .then(() => {});

  const typedKey = apiKey as unknown as ApiKey;

  return {
    context: {
      apiKey: typedKey,
      isAuthenticated: true,
      isTestMode: typedKey.key_type === 'TEST',
    },
  };
}
