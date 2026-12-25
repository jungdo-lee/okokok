// ─── Field Schema ───

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'image'
  | 'file'
  | 'select'
  | 'multiselect'
  | 'date'
  | 'datetime'
  | 'boolean'
  | 'url'
  | 'richtext';

export interface FieldSchema {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
  source?: 'media_library';
  accept?: string;
  maxSize?: number;
  defaultFolder?: string;
  multiple?: boolean;
  maxFiles?: number;
  i18n?: boolean;
  validation?: Record<string, unknown>;
}

// ─── Search Config ───

export type SearchFilterType = 'text' | 'select' | 'dateRange' | 'boolean';

export interface SearchConfig {
  field: string;
  label: string;
  type: SearchFilterType;
}

// ─── Content Type ───

export interface ContentType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  field_schema: FieldSchema[];
  search_config: SearchConfig[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

export interface ContentTypeCreateInput {
  name: string;
  code: string;
  description?: string;
  field_schema: FieldSchema[];
  search_config?: SearchConfig[];
  is_active?: boolean;
}

export interface ContentTypeUpdateInput {
  name?: string;
  code?: string;
  description?: string;
  field_schema?: FieldSchema[];
  search_config?: SearchConfig[];
  is_active?: boolean;
}

// ─── Content ───

export type ContentStatus = 'draft' | 'review_requested' | 'approved' | 'published' | 'archived';

export interface Content {
  id: string;
  content_type_id: string;
  status: ContentStatus;
  data: Record<string, unknown>;
  is_scheduled?: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
  creator?: { name: string } | null;
}

export interface ContentCreateInput {
  content_type_id: string;
  status?: ContentStatus;
  data: Record<string, unknown>;
}

export interface ContentUpdateInput {
  status?: ContentStatus;
  data?: Record<string, unknown>;
}

export interface ContentListResponse {
  data: Content[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

// ─── Content Version ───

export interface ContentVersion {
  id: string;
  content_id: string;
  version_number: number;
  data: Record<string, unknown>;
  status: ContentStatus;
  changed_fields: string[];
  change_summary: string | null;
  created_by: string | null;
  created_at: string;
  creator?: { name: string } | null;
}

// ─── Content Schedule ───

export type ScheduleType = 'PUBLISH' | 'UNPUBLISH' | 'BOTH';
export type ScheduleStatus = 'PENDING' | 'EXECUTED' | 'CANCELLED' | 'FAILED';

export interface ContentSchedule {
  id: string;
  content_id: string;
  schedule_type: ScheduleType;
  status: ScheduleStatus;
  scheduled_at: string;
  end_scheduled_at: string | null;
  executed_at: string | null;
  failure_reason: string | null;
  retry_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  content?: Content;
  creator?: { name: string } | null;
}

// ─── Content Locale ───

export type TranslationStatus = 'DRAFT' | 'COMPLETE' | 'NEEDS_UPDATE';

// ─── Content Approval ───

export interface ContentApproval {
  id: number;
  content_id: string;
  action: string;
  from_status: string;
  to_status: string;
  requested_by: string;
  reason: string | null;
  created_at: string;
  requester?: { name: string } | null;
}

export interface ApprovalListItem {
  id: string;
  content_type_id: string;
  status: ContentStatus;
  data: Record<string, unknown>;
  created_at: string;
  created_by: string | null;
  creator?: { name: string } | null;
  content_type?: { name: string; code: string } | null;
}

export interface ContentApprovalListResponse {
  data: ApprovalListItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

// ─── Content Locale ───

export interface ContentLocale {
  id: string;
  content_id: string;
  locale: string;
  data: Record<string, unknown>;
  translation_status: TranslationStatus;
  translated_by: string | null;
  created_at: string;
  updated_at: string;
}
