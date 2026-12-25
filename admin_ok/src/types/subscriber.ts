export interface Subscriber {
  id: string;
  device_id: string;
  platform: 'web' | 'ios' | 'android' | 'unknown';
  app_version?: string;
  locale: string;
  timezone: string;
  metadata: Record<string, unknown>;
  last_active_at: string;
  created_at: string;
  updated_at: string;
}

export interface SubscriberToken {
  id: string;
  subscriber_id: string;
  token: string;
  token_type: 'EXPO_PUSH' | 'FCM' | 'APNS' | 'WEB_PUSH';
  device_name?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubscriberPreference {
  id: string;
  subscriber_id: string;
  content_type_code: string;
  push_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserContentState {
  id: string;
  subscriber_id: string;
  content_id: string;
  content_type_code: string;
  view_count: number;
  viewed_at: string | null;
  last_viewed_at: string | null;
  is_read: boolean;
  read_at: string | null;
  is_bookmarked: boolean;
  bookmarked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContentStateResponse {
  is_read: boolean;
  is_bookmarked: boolean;
  view_count: number;
}

export interface DeliveryLog {
  id: number;
  subscriber_id: string | null;
  content_id: string | null;
  content_type_code: string | null;
  channel: 'PUSH' | 'WEB_PUSH';
  title: string;
  body: string | null;
  token_used: string | null;
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'FAILED' | 'SKIPPED';
  error_message: string | null;
  sent_at: string | null;
  created_at: string;
}
