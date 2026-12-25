import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { dispatchPushNotification } from '@/lib/notification/push-dispatcher';
import type { SchedulerJob, JobResult } from '@/types/scheduler';
import type { JobHandler } from './index';

export const notificationDispatchHandler: JobHandler = {
  async execute(_job: SchedulerJob): Promise<JobResult> {
    const supabase = createAdminSupabaseClient();

    // Find pending delivery logs that failed and should be retried
    const { data: pendingLogs } = await supabase
      .from('notification_delivery_log')
      .select('content_id, content_type_code, title, body')
      .eq('status', 'FAILED')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: true })
      .limit(10);

    if (!pendingLogs?.length) {
      return { success: true, message: '재시도할 알림이 없습니다.', data: { retried: 0 } };
    }

    // Deduplicate by content_id
    const seen = new Set<string>();
    const uniqueLogs = pendingLogs.filter((log) => {
      if (!log.content_id || seen.has(log.content_id)) return false;
      seen.add(log.content_id);
      return true;
    });

    let retried = 0;
    let failed = 0;

    for (const log of uniqueLogs) {
      try {
        await dispatchPushNotification({
          content_id: log.content_id || undefined,
          content_type_code: log.content_type_code || 'unknown',
          title: log.title,
          body: log.body || undefined,
        });
        retried++;
      } catch (err) {
        console.error('Notification retry failed:', err);
        failed++;
      }
    }

    return {
      success: failed === 0,
      message: `재시도: ${retried}, 실패: ${failed}`,
      data: { retried, failed },
    };
  },
};
