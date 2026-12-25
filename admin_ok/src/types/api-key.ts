export interface ApiKey {
  id: string;
  name: string;
  description: string | null;
  key_prefix: string;
  key_hash: string;
  key_type: 'LIVE' | 'TEST';
  scopes: string[];
  allowed_origins: string[];
  rate_limit_per_minute: number;
  rate_limit_per_day: number;
  is_active: boolean;
  expires_at: string | null;
  last_used_at: string | null;
  total_requests: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  creator?: { name: string };
}

export interface ApiKeyCreateInput {
  name: string;
  description?: string;
  key_type: 'LIVE' | 'TEST';
  scopes?: string[];
  allowed_origins?: string[];
  rate_limit_per_minute?: number;
  rate_limit_per_day?: number;
  expires_at?: string;
}

export interface ApiKeyUpdateInput {
  name?: string;
  description?: string;
  scopes?: string[];
  allowed_origins?: string[];
  rate_limit_per_minute?: number;
  rate_limit_per_day?: number;
  expires_at?: string | null;
}

export interface ApiKeyUsageLog {
  id: number;
  api_key_id: string;
  endpoint: string;
  method: string;
  status_code: number;
  response_time_ms: number | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface ApiKeyUsageStats {
  total_requests: number;
  error_count: number;
  avg_response_time: number;
  requests_by_day: { date: string; count: number }[];
  top_endpoints: { endpoint: string; count: number }[];
}

export interface PublicApiContext {
  apiKey: ApiKey | null;
  isAuthenticated: boolean;
  isTestMode: boolean;
}
