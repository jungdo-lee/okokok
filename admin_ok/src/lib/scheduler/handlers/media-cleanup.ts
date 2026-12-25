import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const mediaCleanupHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const retentionDays = (job.config.retention_days as number) || 30;
    const supabase = createAdminSupabaseClient();
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

    const { data: orphanedFiles } = await supabase
      .from('media_file')
      .select('id, storage_path')
      .eq('reference_count', 0)
      .lt('updated_at', cutoff);

    if (!orphanedFiles?.length) {
      return { success: true, message: '정리할 파일이 없습니다.', data: { deleted: 0 } };
    }

    let deleted = 0;
    for (const file of orphanedFiles) {
      try {
        await supabase.storage.from('media').remove([file.storage_path]);
        await supabase.from('media_file').delete().eq('id', file.id);
        deleted++;
      } catch (err) {
        console.error(`Failed to delete media file ${file.id}:`, err);
      }
    }

    return {
      success: true,
      message: `${deleted}개 파일 삭제 완료`,
      data: { deleted, total: orphanedFiles.length },
    };
  },
};
