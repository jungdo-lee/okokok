// Admin OK CMS Content Types
// API 응답에서 콘텐츠 필드는 item.data 안에 중첩됨

export interface ContentItem {
  id: string;
  content_type_id: string;
  data: Record<string, any>;
  status: string;
  slug?: string;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T = ContentItem> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Notice (공지사항)
export interface NoticeData {
  title: string;
  content: string;
  category: string;
  is_pinned: boolean;
  is_important: boolean;
}

// Banner (배너)
export interface BannerData {
  title: string;
  image_desktop: string;
  image_mobile: string;
  link_url: string;
  link_target: string;
  position: string;
  sort_order: number;
}

// FAQ
export interface FAQData {
  question: string;
  answer: string;
  category: string;
  sort_order: number;
}

// Event (이벤트)
export interface EventData {
  title: string;
  content: string;
  thumbnail: string;
  start_date: string;
  end_date: string;
  link_url: string;
  status: string;
}

// Terms (약관)
export interface TermsData {
  title: string;
  content: string;
  terms_type: string;
  version: string;
  effective_date: string;
  is_required: boolean;
}

// Popup (팝업)
export interface PopupData {
  title: string;
  content: string;
  image: string;
  link_url: string;
  width: number;
  height: number;
  show_today_close: boolean;
  position: string;
}

// Splash (스플래시 이미지)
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
