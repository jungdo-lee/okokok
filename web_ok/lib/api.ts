import type {
  ApiResponse,
  PaginatedData,
  ContentItem,
  NoticeData,
  FAQData,
  BannerData,
  EventData,
  TermsData,
  PopupData,
  SplashData,
  SearchResponse,
  SearchSuggestion,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_ADMIN_OK_API_BASE_URL ||
  "http://localhost:3000/api/public/v1";
const API_KEY = process.env.NEXT_PUBLIC_ADMIN_OK_API_KEY!;

async function fetchAPI<T>(
  path: string,
  params?: Record<string, string>,
  revalidate = 60
): Promise<T> {
  const url = new URL(`${API_BASE}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const res = await fetch(url.toString(), {
    headers: { "X-Api-Key": API_KEY },
    next: { revalidate },
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status}`);
  }

  const json: ApiResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error || "Unknown error");
  }

  return json.data!;
}

/* ── Notices ── */

export async function getNotices(page = 1, limit = 10, category?: string) {
  const params: Record<string, string> = {
    page: String(page),
    limit: String(limit),
    sort: "-is_pinned,-created_at",
  };
  if (category) params["filter[category]"] = category;
  return fetchAPI<PaginatedData<ContentItem<NoticeData>>>(
    "/contents/notice",
    params
  );
}

export async function getNotice(id: string) {
  return fetchAPI<ContentItem<NoticeData>>(`/contents/notice/${id}`);
}

/* ── FAQ ── */

export async function getFAQs(category?: string) {
  const params: Record<string, string> = { sort: "sort_order", limit: "100" };
  if (category) params["filter[category]"] = category;
  return fetchAPI<PaginatedData<ContentItem<FAQData>>>(
    "/contents/faq",
    params
  );
}

/* ── Banners ── */

export async function getBanners(position?: string) {
  const params: Record<string, string> = { sort: "sort_order", limit: "20" };
  if (position) params["filter[position]"] = position;
  return fetchAPI<PaginatedData<ContentItem<BannerData>>>(
    "/contents/banner",
    params
  );
}

/* ── Events ── */

export async function getEvents(page = 1, limit = 12) {
  return fetchAPI<PaginatedData<ContentItem<EventData>>>(
    "/contents/event",
    {
      page: String(page),
      limit: String(limit),
      sort: "-start_date",
    }
  );
}

/* ── Terms ── */

export async function getTerms(type: string) {
  return fetchAPI<PaginatedData<ContentItem<TermsData>>>(
    "/contents/terms",
    {
      "filter[terms_type]": type,
      sort: "-effective_date",
      limit: "1",
    }
  );
}

export async function getTermsList() {
  return fetchAPI<PaginatedData<ContentItem<TermsData>>>(
    "/contents/terms",
    {
      sort: "-effective_date",
      limit: "100",
    }
  );
}

/* ── Popups ── */

export async function getActivePopups() {
  return fetchAPI<PaginatedData<ContentItem<PopupData>>>(
    "/contents/popup",
    {
      sort: "-created_at",
      limit: "10",
    }
  );
}

/* ── Splash ── */

export async function getActiveSplash() {
  return fetchAPI<PaginatedData<ContentItem<SplashData>>>(
    "/contents/splash_image",
    {
      sort: "sort_order",
      limit: "1",
    }
  );
}

/* ── Search ── */

export async function searchContent(q: string, options?: { type?: string; page?: number; limit?: number; sort?: string }) {
  const params: Record<string, string> = { q };
  if (options?.type) params.type = options.type;
  if (options?.page) params.page = String(options.page);
  if (options?.limit) params.limit = String(options.limit);
  if (options?.sort) params.sort = options.sort;
  return fetchAPI<SearchResponse>("/search", params, 0);
}

export async function searchSuggest(q: string, limit = 5) {
  return fetchAPI<{ suggestions: SearchSuggestion[] }>("/search/suggest", { q, limit: String(limit) }, 0);
}
