/* ── API Response Types ── */

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedData<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ContentItem<T = Record<string, unknown>> {
  id: string;
  data: T;
  status: string;
  created_at: string;
  updated_at: string;
}

/* ── Content Data Types ── */

export interface NoticeData {
  title: string;
  category: string;
  content: string;
  is_pinned: boolean;
  start_date?: string;
  end_date?: string;
  attachment?: string;
}

export interface FAQData {
  question: string;
  answer: string;
  category: string;
  sort_order: number;
}

export interface BannerData {
  title: string;
  image_desktop: string;
  image_mobile?: string;
  alt_text?: string;
  link_url?: string;
  link_target?: string;
  position: string;
  sort_order: number;
}

export interface EventData {
  title: string;
  description?: string;
  event_type?: string;
  thumbnail?: string;
  start_date?: string;
  end_date?: string;
  tags?: string[];
  target_url?: string;
}

export interface TermsData {
  title: string;
  terms_type: string;
  version?: string;
  content: string;
  effective_date?: string;
}

export interface PopupData {
  title: string;
  popup_type: string;
  content?: string;
  image?: string;
  link_url?: string;
  cta_text?: string;
  width?: number;
  height?: number;
}

export interface SplashData {
  title: string;
  image: string;
  platform: string;
  screen_type: string;
  display_duration?: number;
  link_url?: string;
  start_date: string;
  end_date?: string;
  is_skippable?: boolean;
  sort_order?: number;
}

/* ── Search Types ── */

export interface SearchResult {
  content_id: string;
  content_type_code: string;
  title: string;
  snippet: string;
  category: string | null;
  score: number;
  published_at: string;
}

export interface SearchSuggestion {
  title: string;
  content_type_code: string;
  content_id: string;
}

export interface SearchResponse {
  data: SearchResult[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  query: string;
}

/* ── Content State Types ── */

export interface ContentStateResponse {
  is_read: boolean;
  is_bookmarked: boolean;
  view_count: number;
}

export interface BookmarkItem {
  content_id: string;
  content_type_code: string;
  bookmarked_at: string;
  content: ContentItem;
}

export interface RecentItem {
  content_id: string;
  content_type_code: string;
  last_viewed_at: string;
  view_count: number;
  content: ContentItem;
}
