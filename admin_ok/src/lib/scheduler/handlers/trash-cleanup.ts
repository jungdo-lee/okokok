import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const trashCleanupHandler: JobHandler = {
  async execute(job: SchedulerJob): Promise<JobResult> {
    const contentRetentionDays = (job.config.content_retention_days as number) || 30;
    const mediaRetentionDays = (job.config.media_retention_days as number) || 30;
    const batchSize = (job.config.batch_size as number) || 100;
    const supabase = createAdminSupabaseClient();

    const contentCutoff = new Date(Date.now() - contentRetentionDays * 24 * 60 * 60 * 1000).toISOString();
    const mediaCutoff = new Date(Date.now() - mediaRetentionDays * 24 * 60 * 60 * 1000).toISOString();

    // Delete expired content (soft-deleted beyond retention)
    const { data: expiredContent } = await supabase
      .from('content')
      .select('id')
      .eq('status', 'deleted')
      .lt('deleted_at', contentCutoff)
      .limit(batchSize);

    let contentDeleted = 0;
    if (expiredContent?.length) {
      const ids = expiredContent.map(c => c.id);
      const { data } = await supabase
        .from('content')
        .delete()
        .in('id', ids)
        .select('id');
      contentDeleted = data?.length || 0;
    }

    // Delete expired media (soft-deleted beyond retention)
    const { data: expiredMedia } = await supabase
      .from('media_file')
      .select('id, storage_path, thumbnail_url')
      .eq('is_deleted', true)
      .lt('deleted_at', mediaCutoff)
      .limit(batchSize);

    let mediaDeleted = 0;
    const storageFreedBytes = 0;
    if (expiredMedia?.length) {
      // Remove files from storage
      const filesToRemove: string[] = [];
      for (const file of expiredMedia) {
        filesToRemove.push(file.storage_path);
        if (file.thumbnail_url) {
          filesToRemove.push(`${file.storage_path}_thumb.webp`);
        }
      }
      if (filesToRemove.length > 0) {
        await supabase.storage.from('media').remove(filesToRemove);
      }

      const ids = expiredMedia.map(m => m.id);
      const { data } = await supabase
        .from('media_file')
        .delete()
        .in('id', ids)
        .select('id');
      mediaDeleted = data?.length || 0;
    }

    return {
      success: true,
      message: `컨텐츠 ${contentDeleted}건, 미디어 ${mediaDeleted}건 영구 삭제 완료`,
      data: { content_deleted: contentDeleted, media_deleted: mediaDeleted, storage_freed_bytes: storageFreedBytes },
    };
  },
};
