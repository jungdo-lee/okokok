import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const versionCleanupHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const keepVersions = (job.config.keep_versions as number) || 10;
    const supabase = createAdminSupabaseClient();

    // Get all content IDs that have versions
    const { data: contents } = await supabase
      .from('content_version')
      .select('content_id')
      .order('content_id');

    if (!contents?.length) {
      return { success: true, message: '정리할 버전이 없습니다.', data: { deleted: 0 } };
    }

    // Unique content IDs
    const contentIds = Array.from(new Set(contents.map(c => c.content_id)));
    let totalDeleted = 0;

    for (const contentId of contentIds) {
      // Get versions for this content, ordered by version_number desc
      const { data: versions } = await supabase
        .from('content_version')
        .select('id')
        .eq('content_id', contentId)
        .order('version_number', { ascending: false });

      if (!versions || versions.length <= keepVersions) continue;

      // Delete versions beyond keepVersions
      const toDelete = versions.slice(keepVersions).map(v => v.id);
      if (toDelete.length > 0) {
        await supabase
          .from('content_version')
          .delete()
          .in('id', toDelete);
        totalDeleted += toDelete.length;
      }
    }

    return {
      success: true,
      message: `${totalDeleted}개 버전 삭제 완료`,
      data: { deleted: totalDeleted, contents_processed: contentIds.length },
    };
  },
};
