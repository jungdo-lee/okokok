export type ConfigValueType = 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON' | 'ARRAY';

export type ConfigCategory = 'auth' | 'security' | 'media' | 'api' | 'content' | 'i18n' | 'scheduler' | 'notification' | 'trash' | 'import' | 'export';

export interface SystemConfig {
  id: string;
  config_key: string;
  config_value: unknown;
  value_type: ConfigValueType;
  category: ConfigCategory;
  label: string;
  description: string | null;
  is_sensitive: boolean;
  default_value: unknown;
  validation: Record<string, unknown> | null;
  sort_order: number;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SystemConfigUpdateInput {
  config_value: unknown;
}
