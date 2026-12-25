import type { SchedulerJob, SchedulerJobType, JobResult } from '@/types/scheduler';
import { contentPublishHandler } from './content-publish';
import { mediaCleanupHandler } from './media-cleanup';
import { auditLogCleanupHandler } from './audit-log-cleanup';
import { registrationCleanupHandler } from './registration-cleanup';
import { versionCleanupHandler } from './version-cleanup';
import { httpCallHandler } from './http-call';
import { executionCleanupHandler } from './execution-cleanup';
import { trashCleanupHandler } from './trash-cleanup';
import { notificationCleanupHandler } from './notification-cleanup';
import { rateCounterCleanupHandler } from './rate-counter-cleanup';
import { apiUsageLogCleanupHandler } from './api-usage-log-cleanup';
import { notificationDispatchHandler } from './notification-dispatch';

export interface JobHandler {
  execute(job: SchedulerJob): Promise<JobResult>;
}

const handlerRegistry: Record<SchedulerJobType, JobHandler> = {
  CONTENT_PUBLISH: contentPublishHandler,
  MEDIA_CLEANUP: mediaCleanupHandler,
  AUDIT_LOG_CLEANUP: auditLogCleanupHandler,
  REGISTRATION_CLEANUP: registrationCleanupHandler,
  VERSION_CLEANUP: versionCleanupHandler,
  HTTP_CALL: httpCallHandler,
  EXECUTION_CLEANUP: executionCleanupHandler,
  TRASH_CLEANUP: trashCleanupHandler,
  NOTIFICATION_CLEANUP: notificationCleanupHandler,
  RATE_COUNTER_CLEANUP: rateCounterCleanupHandler,
  API_USAGE_LOG_CLEANUP: apiUsageLogCleanupHandler,
  NOTIFICATION_DISPATCH: notificationDispatchHandler,
};

export function getHandler(jobType: SchedulerJobType): JobHandler | null {
  return handlerRegistry[jobType] ?? null;
}
