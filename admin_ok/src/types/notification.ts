export type NotificationEventType =
  | 'CONTENT_REVIEW_REQUESTED'
  | 'CONTENT_APPROVED'
  | 'CONTENT_REJECTED'
  | 'CONTENT_PUBLISHED'
  | 'ADMIN_REGISTERED'
  | 'ADMIN_APPROVED'
  | 'ADMIN_REJECTED'
  | 'JOB_FAILED'
  | 'JOB_TIMEOUT'
  | 'SECURITY_ALERT'
  | 'CONTENT_DELETED'
  | 'MEDIA_DELETED';

export type NotificationChannel = 'IN_APP' | 'SLACK';

export interface Notification {
  id: number;
  recipient_id: string;
  event_type: NotificationEventType;
  title: string;
  body?: string;
  link?: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface NotificationChannelLog {
  id: number;
  event_type: NotificationEventType;
  channel: NotificationChannel;
  payload: Record<string, unknown>;
  status: 'SUCCESS' | 'FAILED';
  error_message?: string;
  created_at: string;
}

export interface NotificationUnreadCount {
  count: number;
}

export interface SendNotificationContext {
  event_type: NotificationEventType;
  title: string;
  body?: string;
  link?: string;
  metadata?: Record<string, unknown>;
  actor_id?: string; // who triggered the event (excluded from recipients)
}
