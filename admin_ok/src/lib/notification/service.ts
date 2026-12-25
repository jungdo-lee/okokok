import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { RoleName } from '@/types';
import type { NotificationEventType, SendNotificationContext } from '@/types/notification';
import { sendSlackNotification } from './slack';

// Determine recipients based on event type
async function resolveRecipients(
  eventType: NotificationEventType,
  metadata?: Record<string, unknown>,
  actorId?: string,
): Promise<string[]> {
  const supabase = createAdminSupabaseClient();
  const recipients: string[] = [];

  switch (eventType) {
    case 'CONTENT_REVIEW_REQUESTED':
    case 'ADMIN_REGISTERED':
    case 'JOB_FAILED':
    case 'JOB_TIMEOUT':
    case 'SECURITY_ALERT': {
      // All SUPERADMIN users
      const { data: admins } = await supabase
        .from('admin')
        .select('id')
        .eq('status', 'active')
        .in('role_id', (
          await supabase.from('role').select('id').eq('name', RoleName.SUPERADMIN)
        ).data?.map(r => r.id) || []);
      if (admins) recipients.push(...admins.map(a => a.id));
      break;
    }
    case 'CONTENT_APPROVED':
    case 'CONTENT_REJECTED':
    case 'CONTENT_PUBLISHED': {
      // Content creator
      const contentCreator = metadata?.created_by as string;
      if (contentCreator) recipients.push(contentCreator);
      break;
    }
    case 'CONTENT_DELETED':
    case 'MEDIA_DELETED': {
      // Original creator if different from actor
      const ownerId = metadata?.owner_id as string;
      if (ownerId && ownerId !== actorId) recipients.push(ownerId);
      break;
    }
    default:
      break;
  }

  // Exclude the actor from recipients
  if (actorId) {
    return recipients.filter(id => id !== actorId);
  }

  return recipients;
}

// Slack-eligible event types
const SLACK_EVENTS: NotificationEventType[] = [
  'CONTENT_REVIEW_REQUESTED',
  'CONTENT_REJECTED',
  'ADMIN_REGISTERED',
  'JOB_FAILED',
  'JOB_TIMEOUT',
  'SECURITY_ALERT',
];

export async function sendNotification(context: SendNotificationContext): Promise<void> {
  const supabase = createAdminSupabaseClient();

  try {
    // 1. Resolve recipients
    const recipientIds = await resolveRecipients(context.event_type, context.metadata, context.actor_id);
    if (recipientIds.length === 0) return;

    // 2. Create notification records (one per recipient)
    const notifications = recipientIds.map(recipientId => ({
      recipient_id: recipientId,
      event_type: context.event_type,
      title: context.title,
      body: context.body || null,
      link: context.link || null,
      metadata: context.metadata || {},
      is_read: false,
    }));

    await supabase.from('notification').insert(notifications);

    // 3. Send to Slack if applicable (fire-and-forget)
    if (SLACK_EVENTS.includes(context.event_type)) {
      sendSlackNotification(
        context.event_type,
        context.title,
        context.body,
        context.link,
        context.metadata,
      ).catch(err => console.error('[Notification] Slack send error:', err));
    }
  } catch (err) {
    console.error('[Notification] Service error:', err);
  }
}
