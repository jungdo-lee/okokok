import type { NotificationEventType } from '@/types/notification';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { NOTIFICATION_EVENT_LABELS } from '@/constants';

interface SlackMessage {
  blocks: Record<string, unknown>[];
}

function buildSlackMessage(eventType: NotificationEventType, title: string, body?: string, link?: string, metadata?: Record<string, unknown>): SlackMessage {
  const blocks: Record<string, unknown>[] = [
    {
      type: 'header',
      text: { type: 'plain_text', text: `${getEventEmoji(eventType)} ${title}` },
    },
  ];

  const fields: Record<string, unknown>[] = [];
  if (body) {
    fields.push({ type: 'mrkdwn', text: `*내용:*\n${body}` });
  }
  fields.push({ type: 'mrkdwn', text: `*유형:*\n${NOTIFICATION_EVENT_LABELS[eventType] || eventType}` });
  fields.push({ type: 'mrkdwn', text: `*시각:*\n${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}` });

  if (metadata) {
    Object.entries(metadata).forEach(([key, value]) => {
      if (typeof value === 'string') {
        fields.push({ type: 'mrkdwn', text: `*${key}:*\n${value}` });
      }
    });
  }

  if (fields.length > 0) {
    blocks.push({ type: 'section', fields: fields.slice(0, 10) });
  }

  if (link) {
    blocks.push({
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: '확인하기' },
          url: link.startsWith('http') ? link : `${process.env.NEXT_PUBLIC_BASE_URL || ''}${link}`,
        },
      ],
    });
  }

  return { blocks };
}

function getEventEmoji(eventType: NotificationEventType): string {
  const emojiMap: Record<string, string> = {
    CONTENT_REVIEW_REQUESTED: '📋',
    CONTENT_APPROVED: '✅',
    CONTENT_REJECTED: '❌',
    CONTENT_PUBLISHED: '🌐',
    ADMIN_REGISTERED: '👤',
    JOB_FAILED: '🚨',
    JOB_TIMEOUT: '⏰',
    SECURITY_ALERT: '🛡️',
    CONTENT_DELETED: '🗑️',
    MEDIA_DELETED: '🗑️',
  };
  return emojiMap[eventType] || '🔔';
}

export async function sendSlackNotification(
  eventType: NotificationEventType,
  title: string,
  body?: string,
  link?: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  const supabase = createAdminSupabaseClient();

  // Check if Slack is enabled
  const { data: enabledConfig } = await supabase
    .from('system_config')
    .select('config_value')
    .eq('config_key', 'notification.slack.enabled')
    .single();

  if (!enabledConfig || enabledConfig.config_value !== true) return;

  // Check if this event type should be sent to Slack
  const { data: eventsConfig } = await supabase
    .from('system_config')
    .select('config_value')
    .eq('config_key', 'notification.slack.events')
    .single();

  if (eventsConfig?.config_value) {
    const allowedEvents = String(eventsConfig.config_value).split(',').map(s => s.trim());
    if (!allowedEvents.includes(eventType)) return;
  }

  // Get webhook URL
  const { data: urlConfig } = await supabase
    .from('system_config')
    .select('config_value')
    .eq('config_key', 'notification.slack.webhook_url')
    .single();

  const webhookUrl = urlConfig?.config_value ? String(urlConfig.config_value) : '';
  if (!webhookUrl) return;

  const message = buildSlackMessage(eventType, title, body, link, metadata);
  let lastError = '';

  // Retry up to 3 times
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
      });

      const status = response.ok ? 'SUCCESS' : 'FAILED';
      if (!response.ok) {
        lastError = `HTTP ${response.status}: ${await response.text()}`;
      }

      await supabase.from('notification_channel_log').insert({
        event_type: eventType,
        channel: 'SLACK',
        payload: message as unknown as Record<string, unknown>,
        status,
        error_message: response.ok ? null : lastError,
      });

      if (response.ok) return;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }

    // Wait 5 seconds before retry
    if (attempt < 2) {
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }

  // Final failure log
  await supabase.from('notification_channel_log').insert({
    event_type: eventType,
    channel: 'SLACK',
    payload: message as unknown as Record<string, unknown>,
    status: 'FAILED',
    error_message: `3회 재시도 실패: ${lastError}`,
  });
}
