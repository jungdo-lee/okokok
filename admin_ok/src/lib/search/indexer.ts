import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { extractTitle, extractBody, extractCategory, extractTags } from './utils';

/**
 * Sync a single content item to the search index.
 * Called when content is published or updated.
 */
export async function syncContentToIndex(contentId: string): Promise<void> {
  const supabase = createAdminSupabaseClient();

  // Fetch content with its type
  const { data: content } = await supabase
    .from('content')
    .select('id, data, status, content_type_id, created_at, updated_at, content_type:content_type_id(id, code)')
    .eq('id', contentId)
    .single();

  if (!content) return;

  const contentType = content.content_type as unknown as { id: string; code: string };
  const contentData = (content.data || {}) as Record<string, unknown>;

  const indexRow = {
    content_id: content.id,
    content_type_id: contentType.id,
    content_type_code: contentType.code,
    title: extractTitle(contentData),
    body: extractBody(contentData),
    category: extractCategory(contentData),
    tags: extractTags(contentData),
    status: content.status,
    published_at: content.status === 'published' ? new Date().toISOString() : null,
  };

  await supabase
    .from('content_search_index')
    .upsert(indexRow, { onConflict: 'content_id' });
}

/**
 * Remove a content item from the search index.
 */
export async function removeFromIndex(contentId: string): Promise<void> {
  const supabase = createAdminSupabaseClient();
  await supabase
    .from('content_search_index')
    .delete()
    .eq('content_id', contentId);
}

/**
 * Backfill search index for all published content.
 * Run once after deploying migration 038.
 */
export async function backfillSearchIndex(): Promise<{ indexed: number; failed: number }> {
  const supabase = createAdminSupabaseClient();
  let indexed = 0;
  let failed = 0;

  const { data: contents } = await supabase
    .from('content')
    .select('id, data, status, content_type_id, content_type:content_type_id(id, code)')
    .eq('status', 'published')
    .order('created_at', { ascending: true });

  if (!contents) return { indexed, failed };

  for (const content of contents) {
    try {
      const contentType = content.content_type as unknown as { id: string; code: string };
      const contentData = (content.data || {}) as Record<string, unknown>;

      await supabase
        .from('content_search_index')
        .upsert({
          content_id: content.id,
          content_type_id: contentType.id,
          content_type_code: contentType.code,
          title: extractTitle(contentData),
          body: extractBody(contentData),
          category: extractCategory(contentData),
          tags: extractTags(contentData),
          status: content.status,
          published_at: new Date().toISOString(),
        }, { onConflict: 'content_id' });

      indexed++;
    } catch {
      failed++;
    }
  }

  return { indexed, failed };
}
