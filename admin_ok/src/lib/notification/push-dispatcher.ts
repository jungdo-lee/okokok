import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { messaging } from './firebase';
import type { Message } from 'firebase-admin/messaging';

interface DispatchOptions {
  content_id?: string;
  content_type_code: string;
  title: string;
  body?: string;
}

interface DispatchResult {
  target_count: number;
  sent: number;
  failed: number;
  skipped: number;
}

const BATCH_SIZE = 500; // FCM sendEach limit

/**
 * Dispatch push notifications to subscribers who opted in for a specific content type.
 * Uses Firebase Cloud Messaging (FCM) via firebase-admin SDK.
 */
export async function dispatchPushNotification(
  options: DispatchOptions
): Promise<DispatchResult> {
  const supabase = createAdminSupabaseClient();
  const { content_id, content_type_code, title, body } = options;

  // Duplicate prevention: check if we already sent for this content_id within 1 hour
  if (content_id) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: existing } = await supabase
      .from('notification_delivery_log')
      .select('id')
      .eq('content_id', content_id)
      .in('status', ['SENT', 'DELIVERED', 'PENDING'])
      .gte('created_at', oneHourAgo)
      .limit(1);

    if (existing && existing.length > 0) {
      return { target_count: 0, sent: 0, failed: 0, skipped: 0 };
    }
  }

  // Find subscribers who have push_enabled for this content type
  const { data: subscribers } = await supabase
    .from('public_subscriber_preference')
    .select('subscriber_id')
    .eq('content_type_code', content_type_code)
    .eq('push_enabled', true);

  if (!subscribers || subscribers.length === 0) {
    return { target_count: 0, sent: 0, failed: 0, skipped: 0 };
  }

  const subscriberIds = subscribers.map((s) => s.subscriber_id);

  // Get active tokens for these subscribers
  const { data: tokens } = await supabase
    .from('public_subscriber_token')
    .select('id, subscriber_id, token')
    .in('subscriber_id', subscriberIds)
    .eq('is_active', true);

  if (!tokens || tokens.length === 0) {
    return { target_count: subscriberIds.length, sent: 0, failed: 0, skipped: subscriberIds.length };
  }

  let sent = 0;
  let failed = 0;
  const skipped = 0;

  // Build FCM messages
  const entries = tokens.map((t) => ({
    message: {
      token: t.token,
      notification: {
        title,
        body: body || undefined,
      },
      data: {
        content_type_code,
        ...(content_id ? { content_id } : {}),
      },
      android: {
        priority: 'high' as const,
        notification: { sound: 'default' },
      },
      apns: {
        payload: { aps: { sound: 'default' } },
      },
    } satisfies Message,
    tokenRow: t,
  }));

  // Batch send via FCM
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    const batch = entries.slice(i, i + BATCH_SIZE);
    const messages = batch.map((b) => b.message);

    try {
      const response = await messaging.sendEach(messages);

      for (let j = 0; j < batch.length; j++) {
        const result = response.responses[j];
        const tokenRow = batch[j].tokenRow;
        const status = result.success ? 'SENT' : 'FAILED';
        const errorMessage = result.error?.message || null;

        if (result.success) {
          sent++;
        } else {
          failed++;
          // Deactivate invalid tokens
          const errorCode = result.error?.code;
          if (
            errorCode === 'messaging/registration-token-not-registered' ||
            errorCode === 'messaging/invalid-registration-token'
          ) {
            supabase
              .from('public_subscriber_token')
              .update({ is_active: false, updated_at: new Date().toISOString() })
              .eq('id', tokenRow.id)
              .then(() => {});
          }
        }

        // Log delivery
        supabase
          .from('notification_delivery_log')
          .insert({
            subscriber_id: tokenRow.subscriber_id,
            content_id: content_id || null,
            content_type_code,
            channel: 'PUSH',
            title,
            body: body || null,
            token_used: tokenRow.token,
            status,
            error_message: errorMessage,
            sent_at: status === 'SENT' ? new Date().toISOString() : null,
          })
          .then(() => {});
      }
    } catch (err) {
      console.error('FCM sendEach batch error:', err);
      for (const b of batch) {
        failed++;
        supabase
          .from('notification_delivery_log')
          .insert({
            subscriber_id: b.tokenRow.subscriber_id,
            content_id: content_id || null,
            content_type_code,
            channel: 'PUSH',
            title,
            body: body || null,
            token_used: b.tokenRow.token,
            status: 'FAILED',
            error_message: String(err),
          })
          .then(() => {});
      }
    }
  }

  return {
    target_count: tokens.length,
    sent,
    failed,
    skipped,
  };
}
