import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const executionCleanupHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const retentionDays = (job.config.retention_days as number) || 30;
    const supabase = createAdminSupabaseClient();
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

    const { data } = await supabase
      .from('scheduler_execution')
      .delete()
      .lt('started_at', cutoff)
      .select('id');

    const deleted = data?.length || 0;

    return {
      success: true,
      message: `${deleted}개 실행 이력 삭제 완료`,
      data: { deleted },
    };
  },
};
