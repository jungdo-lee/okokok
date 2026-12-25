/**
 * Strip HTML tags and return plain text
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract title from content data based on common field names
 */
export function extractTitle(data: Record<string, unknown>): string {
  return String(data.title || data.question || data.name || '');
}

/**
 * Extract body/description text from content data
 */
export function extractBody(data: Record<string, unknown>): string {
  const raw = String(data.content || data.answer || data.description || data.body || '');
  return stripHtml(raw);
}

/**
 * Extract category from content data
 */
export function extractCategory(data: Record<string, unknown>): string | null {
  return (data.category as string) || null;
}

/**
 * Extract tags from content data
 */
export function extractTags(data: Record<string, unknown>): string[] {
  if (Array.isArray(data.tags)) return data.tags.map(String);
  return [];
}
