import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { dispatchPushNotification } from '@/lib/notification/push-dispatcher';
import { syncContentToIndex } from '@/lib/search/indexer';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const contentPublishHandler: JobHandler = {
  async execute(_job: SchedulerJob): Promise<JobResult> {
    const supabase = createAdminSupabaseClient();
    const now = new Date().toISOString();

    const { data: pendingSchedules } = await supabase
      .from('content_schedule')
      .select('*, content(id, status)')
      .eq('status', 'PENDING')
      .lte('scheduled_at', now)
      .order('scheduled_at', { ascending: true });

    if (!pendingSchedules?.length) {
      return { success: true, message: '처리할 예약이 없습니다.', data: { executed: 0 } };
    }

    let executed = 0;
    let failed = 0;

    for (const schedule of pendingSchedules) {
      try {
        let newStatus: string;
        if (schedule.schedule_type === 'PUBLISH') {
          newStatus = 'published';
        } else if (schedule.schedule_type === 'UNPUBLISH') {
          newStatus = 'archived';
        } else {
          newStatus = 'published';
        }

        if (newStatus === 'published' && schedule.content?.status !== 'approved') {
          const reason = `컨텐츠 상태가 '${schedule.content?.status || 'unknown'}'이므로 발행할 수 없습니다.`;
          await supabase
            .from('content_schedule')
            .update({ status: 'FAILED', failure_reason: reason })
            .eq('id', schedule.id);
          failed++;
          continue;
        }

        await supabase
          .from('content')
          .update({ status: newStatus, is_scheduled: false, updated_at: now })
          .eq('id', schedule.content_id);

        await supabase
          .from('content_schedule')
          .update({ status: 'EXECUTED', executed_at: now })
          .eq('id', schedule.id);

        logActivity({
          admin_id: schedule.created_by || 'SYSTEM',
          admin_name: 'SYSTEM',
          action: ActivityAction.EXECUTE_SCHEDULE,
          target_type: 'content_schedule',
          target_id: schedule.id,
          target_label: `예약 실행: ${schedule.schedule_type}`,
        }).catch(console.error);

        // Fire-and-forget: sync search index + push notification on publish
        if (newStatus === 'published') {
          syncContentToIndex(schedule.content_id).catch(console.error);

          // Fetch content data for notification title
          const { data: contentData } = await supabase
            .from('content')
            .select('data, content_type:content_type_id(code)')
            .eq('id', schedule.content_id)
            .single();

          if (contentData) {
            const contentType = contentData.content_type as unknown as { code: string };
            const data = (contentData.data || {}) as Record<string, unknown>;
            const title = String(data.title || data.question || '새 콘텐츠');
            dispatchPushNotification({
              content_id: schedule.content_id,
              content_type_code: contentType.code,
              title,
            }).catch(console.error);
          }
        }

        executed++;
      } catch (err) {
        const newRetry = (schedule.retry_count || 0) + 1;
        const updateData: Record<string, unknown> = { retry_count: newRetry };
        if (newRetry >= 3) {
          updateData.status = 'FAILED';
          updateData.failure_reason = String(err);
        }
        await supabase
          .from('content_schedule')
          .update(updateData)
          .eq('id', schedule.id);
        failed++;
      }
    }

    return {
      success: failed === 0,
      message: `실행: ${executed}, 실패: ${failed}, 총: ${pendingSchedules.length}`,
      data: { executed, failed, total: pendingSchedules.length },
    };
  },
};
