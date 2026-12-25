import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const rateCounterCleanupHandler: JobHandler = {
  async execute(_job: SchedulerJob): Promise<JobResult> {
    const supabase = createAdminSupabaseClient();

    // Delete rate counters older than 2 hours (minute counters expire quickly)
    const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    const { data } = await supabase
      .from('api_key_rate_counter')
      .delete()
      .lt('created_at', cutoff)
      .select('id');

    const deleted = data?.length || 0;

    return {
      success: true,
      message: `Rate counter ${deleted}건 삭제 완료`,
      data: { deleted },
    };
  },
};
