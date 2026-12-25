import { Platform } from 'react-native';
import { ApiResponse, ContentItem, PaginatedResponse } from '../types/content';

const BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'http://localhost:3000/api/public/v1';
const API_KEY =
  process.env.EXPO_PUBLIC_API_KEY || '';

class AdminOkAPI {
  private async request<T>(
    path: string,
    params?: Record<string, string>,
  ): Promise<T> {
    const url = new URL(`${BASE_URL}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    }

    const res = await fetch(url.toString(), {
      headers: { 'X-Api-Key': API_KEY },
    });

    if (res.status === 429) {
      const retryAfter = res.headers.get('Retry-After') || '60';
      throw new Error(`Rate limit exceeded. Retry after ${retryAfter}s`);
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }

    const json: ApiResponse<T> = await res.json();
    if (!json.success) {
      throw new Error(json.error || 'API Error');
    }
    return json.data!;
  }

  // 공지사항
  async getNotices(page = 1, limit = 20) {
    return this.request<PaginatedResponse>('/contents/notice', {
      page: String(page),
      limit: String(limit),
      sort: '-is_pinned,-created_at',
    });
  }

  async getNotice(id: string) {
    return this.request<ContentItem>(`/contents/notice/${id}`);
  }

  // FAQ
  async getFAQs(category?: string) {
    const params: Record<string, string> = {
      sort: 'sort_order',
      limit: '100',
    };
    if (category) params['filter[category]'] = category;
    return this.request<PaginatedResponse>('/contents/faq', params);
  }

  // 배너
  async getBanners(position?: string) {
    const params: Record<string, string> = {
      sort: 'sort_order',
      limit: '20',
    };
    if (position) params['filter[position]'] = position;
    return this.request<PaginatedResponse>('/contents/banner', params);
  }

  // 이벤트
  async getEvents(page = 1) {
    return this.request<PaginatedResponse>('/contents/event', {
      page: String(page),
      limit: '12',
      sort: '-start_date',
    });
  }

  // 약관
  async getTerms(type: string) {
    return this.request<PaginatedResponse>('/contents/terms', {
      'filter[terms_type]': type,
      sort: '-effective_date',
      limit: '1',
    });
  }

  // 팝업
  async getPopups() {
    return this.request<PaginatedResponse>('/contents/popup', {
      sort: '-created_at',
      limit: '10',
    });
  }

  // 스플래시
  async getSplash() {
    return this.request<PaginatedResponse>('/contents/splash_image', {
      sort: 'sort_order',
      limit: '1',
    });
  }

  // 이미지 리사이즈 URL
  imageUrl(mediaId: string, width: number = 400, format = 'webp') {
    return `${BASE_URL}/media/${mediaId}/resize?w=${width}&format=${format}&q=80`;
  }

  // Subscriber
  async registerSubscriber(deviceId: string) {
    const res = await fetch(`${BASE_URL}/subscribers/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': API_KEY },
      body: JSON.stringify({ device_id: deviceId, platform: Platform.OS, locale: 'ko' }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Registration failed');
    return json.data as { subscriber_id: string; is_new: boolean };
  }

  // Content State
  private subscriberHeaders(): Record<string, string> {
    // Import subscriberStore to get subscriberId
    const { useSubscriberStore } = require('../store/subscriberStore');
    const sid = useSubscriberStore.getState().subscriberId;
    return {
      'X-Api-Key': API_KEY,
      'Content-Type': 'application/json',
      ...(sid ? { 'X-Subscriber-Id': sid } : {}),
    };
  }

  async recordView(contentId: string, contentTypeCode: string) {
    const res = await fetch(`${BASE_URL}/subscribers/me/contents/${contentId}/view`, {
      method: 'POST',
      headers: this.subscriberHeaders(),
      body: JSON.stringify({ content_type_code: contentTypeCode }),
    });
    return res.json();
  }

  async markAsRead(contentId: string, contentTypeCode: string) {
    const res = await fetch(`${BASE_URL}/subscribers/me/contents/${contentId}/read`, {
      method: 'POST',
      headers: this.subscriberHeaders(),
      body: JSON.stringify({ content_type_code: contentTypeCode }),
    });
    return res.json();
  }

  async toggleBookmark(contentId: string, contentTypeCode: string, add: boolean) {
    const res = await fetch(`${BASE_URL}/subscribers/me/contents/${contentId}/bookmark`, {
      method: add ? 'POST' : 'DELETE',
      headers: this.subscriberHeaders(),
      body: add ? JSON.stringify({ content_type_code: contentTypeCode }) : undefined,
    });
    return res.json();
  }

  async getBookmarks(page = 1, limit = 20) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`${BASE_URL}/subscribers/me/bookmarks?${params}`, {
      headers: this.subscriberHeaders(),
    });
    return res.json();
  }

  async getRecents(page = 1, limit = 20) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const res = await fetch(`${BASE_URL}/subscribers/me/recents?${params}`, {
      headers: this.subscriberHeaders(),
    });
    return res.json();
  }

  async getContentStates(contentIds: string[]) {
    const res = await fetch(`${BASE_URL}/subscribers/me/contents/states`, {
      method: 'POST',
      headers: this.subscriberHeaders(),
      body: JSON.stringify({ content_ids: contentIds }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to get states');
    return json.data;
  }

  // Preferences
  async getPreferences() {
    const res = await fetch(`${BASE_URL}/subscribers/me/preferences`, {
      headers: this.subscriberHeaders(),
    });
    return res.json();
  }

  async updatePreferences(preferences: { content_type_code: string; push_enabled: boolean }[]) {
    const res = await fetch(`${BASE_URL}/subscribers/me/preferences`, {
      method: 'PUT',
      headers: this.subscriberHeaders(),
      body: JSON.stringify({ preferences }),
    });
    return res.json();
  }

  async registerToken(token: string, tokenType: 'FCM' | 'APNS' = 'FCM', deviceName?: string) {
    const res = await fetch(`${BASE_URL}/subscribers/me/tokens`, {
      method: 'PUT',
      headers: this.subscriberHeaders(),
      body: JSON.stringify({ token, token_type: tokenType, device_name: deviceName }),
    });
    return res.json();
  }

  async deactivateToken(token: string) {
    const res = await fetch(`${BASE_URL}/subscribers/me/tokens`, {
      method: 'DELETE',
      headers: this.subscriberHeaders(),
      body: JSON.stringify({ token }),
    });
    return res.json();
  }
}

export const api = new AdminOkAPI();
