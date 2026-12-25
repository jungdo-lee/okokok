import type { ApiKey } from '@/types/api-key';

export function checkScope(apiKey: ApiKey | null, typeCode: string): boolean {
  // No API key (anonymous) or empty scopes — allow all
  if (!apiKey) return true;
  if (!apiKey.scopes || apiKey.scopes.length === 0) return true;

  return apiKey.scopes.includes(typeCode);
}
