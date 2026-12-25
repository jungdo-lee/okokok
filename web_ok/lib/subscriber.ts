const SUBSCRIBER_KEY = "subscriber_id";
const DEVICE_KEY = "device_id";
const API_BASE =
  process.env.NEXT_PUBLIC_ADMIN_OK_API_BASE_URL ||
  "http://localhost:3000/api/public/v1";
const API_KEY = process.env.NEXT_PUBLIC_ADMIN_OK_API_KEY!;

export function getSubscriberId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SUBSCRIBER_KEY);
}

export function getDeviceId(): string {
  if (typeof window === "undefined") return "";
  let deviceId = localStorage.getItem(DEVICE_KEY);
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, deviceId);
  }
  return deviceId;
}

let _registerPromise: Promise<string> | null = null;

export async function ensureSubscriber(): Promise<string> {
  const existing = getSubscriberId();
  if (existing) return existing;

  // Deduplicate concurrent registration calls
  if (_registerPromise) return _registerPromise;

  _registerPromise = (async () => {
    const deviceId = getDeviceId();
    const res = await fetch(`${API_BASE}/subscribers/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": API_KEY },
      body: JSON.stringify({ device_id: deviceId, platform: "web", locale: "ko" }),
    });
    const json = await res.json();
    if (json.success) {
      localStorage.setItem(SUBSCRIBER_KEY, json.data.subscriber_id);
      return json.data.subscriber_id;
    }
    throw new Error("Failed to register subscriber");
  })();

  try {
    return await _registerPromise;
  } finally {
    _registerPromise = null;
  }
}

export async function subscriberFetch(path: string, options?: RequestInit): Promise<Response> {
  const subscriberId = await ensureSubscriber();
  return fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": API_KEY,
      "X-Subscriber-Id": subscriberId,
      ...options?.headers,
    },
  });
}

/* ── Subscriber Content State (Client-side) ── */

export async function recordView(contentId: string, contentTypeCode: string) {
  const res = await subscriberFetch(`/subscribers/me/contents/${contentId}/view`, {
    method: "POST",
    body: JSON.stringify({ content_type_code: contentTypeCode }),
  });
  return res.json();
}

export async function markAsRead(contentId: string, contentTypeCode: string) {
  const res = await subscriberFetch(`/subscribers/me/contents/${contentId}/read`, {
    method: "POST",
    body: JSON.stringify({ content_type_code: contentTypeCode }),
  });
  return res.json();
}

export async function toggleBookmark(contentId: string, contentTypeCode: string, add: boolean) {
  const res = await subscriberFetch(`/subscribers/me/contents/${contentId}/bookmark`, {
    method: add ? "POST" : "DELETE",
    body: add ? JSON.stringify({ content_type_code: contentTypeCode }) : undefined,
  });
  return res.json();
}

export async function getBookmarks(page = 1, limit = 20, contentTypeCode?: string) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (contentTypeCode) params.set("content_type_code", contentTypeCode);
  const res = await subscriberFetch(`/subscribers/me/bookmarks?${params.toString()}`);
  return res.json();
}

export async function getRecents(page = 1, limit = 20) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  const res = await subscriberFetch(`/subscribers/me/recents?${params.toString()}`);
  return res.json();
}

export async function getContentStates(contentIds: string[]) {
  const res = await subscriberFetch(`/subscribers/me/contents/states`, {
    method: "POST",
    body: JSON.stringify({ content_ids: contentIds }),
  });
  return res.json();
}
