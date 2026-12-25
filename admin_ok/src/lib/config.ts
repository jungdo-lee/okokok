import { createAdminSupabaseClient } from '@/lib/supabase/admin';

let configCache: Map<string, unknown> = new Map();
let cacheLoaded = false;

export async function loadConfig() {
  const supabase = createAdminSupabaseClient();
  const { data } = await supabase.from('system_config').select('config_key, config_value');
  if (data) {
    configCache = new Map();
    data.forEach(c => configCache.set(c.config_key, c.config_value));
    cacheLoaded = true;
  }
}

export function getConfig<T>(key: string, fallback?: T): T {
  if (configCache.has(key)) return configCache.get(key) as T;
  return fallback as T;
}

export async function getConfigAsync<T>(key: string, fallback?: T): Promise<T> {
  if (!cacheLoaded) await loadConfig();
  return getConfig(key, fallback);
}

export function invalidateCache() {
  cacheLoaded = false;
  configCache.clear();
}
