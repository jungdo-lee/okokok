import crypto from 'crypto';

interface GeneratedKey {
  fullKey: string;
  prefix: string;
  hash: string;
}

export function generateApiKey(type: 'LIVE' | 'TEST'): GeneratedKey {
  const randomBytes = crypto.randomBytes(32).toString('hex');
  const prefix = type === 'LIVE' ? 'ak_live_' : 'ak_test_';
  const fullKey = `${prefix}${randomBytes}`;
  const hash = hashApiKey(fullKey);

  return { fullKey, prefix: fullKey.substring(0, 12), hash };
}

export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function validateApiKeyFormat(key: string): boolean {
  return /^ak_(live|test)_[a-f0-9]{64}$/.test(key);
}
