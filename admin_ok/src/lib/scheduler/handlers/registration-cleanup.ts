import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const registrationCleanupHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const retentionDays = (job.config.retention_days as number) || 30;
    const supabase = createAdminSupabaseClient();
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

    const { data } = await supabase
      .from('admin')
      .delete()
      .eq('status', 'rejected')
      .lt('updated_at', cutoff)
      .select('id');

    const deleted = data?.length || 0;

    return {
      success: true,
      message: `${deleted}개 거절된 가입 신청 삭제 완료`,
      data: { deleted },
    };
  },
};
