import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const notificationCleanupHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const retentionDays = (job.config.retention_days as number) || 90;
    const supabase = createAdminSupabaseClient();
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

    const { data } = await supabase
      .from('notification')
      .delete()
      .lt('created_at', cutoff)
      .select('id');

    const deleted = data?.length || 0;

    // Also clean up old channel logs
    const { data: logData } = await supabase
      .from('notification_channel_log')
      .delete()
      .lt('created_at', cutoff)
      .select('id');

    const logsDeleted = logData?.length || 0;

    return {
      success: true,
      message: `알림 ${deleted}건, 채널 로그 ${logsDeleted}건 삭제 완료`,
      data: { notifications_deleted: deleted, logs_deleted: logsDeleted },
    };
  },
};
