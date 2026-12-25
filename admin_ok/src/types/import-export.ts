export interface ImportValidationDetail {
  row: number;
  field: string;
  value: string | null;
  level: 'ERROR' | 'WARNING';
  message: string;
}

export interface ImportValidationResult {
  total_rows: number;
  valid: number;
  errors: number;
  warnings: number;
  details: ImportValidationDetail[];
  preview: Record<string, unknown>[];
  validation_token: string;
}

export interface ImportExecuteResult {
  inserted: number;
  updated: number;
  skipped: number;
  errors: { row: number; reason: string }[];
  duration_ms: number;
}

export interface ExportOptions {
  format: 'csv' | 'xlsx';
  scope: 'selected' | 'filtered' | 'all';
  selected_ids?: string[];
  fields?: string[];
  content_type_id?: string;
  status?: string;
  search?: string;
}
