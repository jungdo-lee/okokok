import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const apiUsageLogCleanupHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const retentionDays = (job.config.retention_days as number) || 90;
    const supabase = createAdminSupabaseClient();
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

    const { data } = await supabase
      .from('api_key_usage_log')
      .delete()
      .lt('created_at', cutoff)
      .select('id');

    const deleted = data?.length || 0;

    return {
      success: true,
      message: `API 사용 로그 ${deleted}건 삭제 완료`,
      data: { deleted },
    };
  },
};
