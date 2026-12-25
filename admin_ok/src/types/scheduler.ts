export type SchedulerJobType =
  | 'CONTENT_PUBLISH'
  | 'MEDIA_CLEANUP'
  | 'AUDIT_LOG_CLEANUP'
  | 'REGISTRATION_CLEANUP'
  | 'VERSION_CLEANUP'
  | 'HTTP_CALL'
  | 'EXECUTION_CLEANUP'
  | 'TRASH_CLEANUP'
  | 'NOTIFICATION_CLEANUP'
  | 'RATE_COUNTER_CLEANUP'
  | 'API_USAGE_LOG_CLEANUP'
  | 'NOTIFICATION_DISPATCH';

export type SchedulerExecutionStatus = 'RUNNING' | 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'SKIPPED';

export type SchedulerTriggerType = 'SCHEDULER' | 'MANUAL';

export interface SchedulerJob {
  id: string;
  name: string;
  job_type: SchedulerJobType;
  cron_expression: string;
  description?: string;
  config: Record<string, unknown>;
  is_active: boolean;
  timeout_seconds: number;
  max_retries: number;
  retry_delay_seconds: number;
  last_run_at?: string;
  next_run_at?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  creator?: { name: string };
}

export interface SchedulerExecution {
  id: number;
  job_id: string;
  status: SchedulerExecutionStatus;
  started_at: string;
  finished_at?: string;
  duration_ms?: number;
  result?: Record<string, unknown>;
  error_message?: string;
  retry_count: number;
  triggered_by: SchedulerTriggerType;
  job?: { name: string; job_type: SchedulerJobType };
}

export interface SchedulerJobInput {
  name: string;
  job_type: SchedulerJobType;
  cron_expression: string;
  description?: string;
  config?: Record<string, unknown>;
  is_active?: boolean;
  timeout_seconds?: number;
  max_retries?: number;
  retry_delay_seconds?: number;
}

export interface SchedulerStats {
  total_jobs: number;
  active_jobs: number;
  total_executions_today: number;
  failed_executions_today: number;
  avg_duration_ms: number;
  recent_failures: SchedulerExecution[];
}

export interface JobTypeMetadata {
  type: SchedulerJobType;
  label: string;
  description: string;
  config_schema: Record<string, { type: string; label: string; default?: unknown; required?: boolean }>;
}

export interface JobResult {
  success: boolean;
  message?: string;
  data?: Record<string, unknown>;
}
