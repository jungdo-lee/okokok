import { createAdminSupabaseClient } from '@/lib/supabase/admin';

/**
 * Extract media file IDs from content data
 * Scans for UUID patterns that might be media file references
 */
export function extractMediaIds(data: Record<string, unknown>): string[] {
  const ids: string[] = [];

  const scanValue = (value: unknown) => {
    if (typeof value === 'string') {
      // Match UUIDs that could be media file IDs
      const uuidPattern = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
      const matches = value.match(uuidPattern);
      if (matches) {
        ids.push(...matches);
      }
    } else if (Array.isArray(value)) {
      value.forEach(scanValue);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(scanValue);
    }
  };

  scanValue(data);
  return Array.from(new Set(ids)); // deduplicate
}

/**
 * Update media reference counts when content is created/updated/deleted
 * Fire-and-forget: errors are logged but don't block the operation
 */
export async function updateMediaRefCounts(
  beforeIds: string[],
  afterIds: string[]
): Promise<void> {
  try {
    const supabase = createAdminSupabaseClient();

    const added = afterIds.filter(id => !beforeIds.includes(id));
    const removed = beforeIds.filter(id => !afterIds.includes(id));

    // Increment for new references
    if (added.length > 0) {
      for (const id of added) {
        const { data: current } = await supabase
          .from('media_file')
          .select('reference_count')
          .eq('id', id)
          .single();

        if (current) {
          await supabase
            .from('media_file')
            .update({ reference_count: (current.reference_count || 0) + 1 })
            .eq('id', id);
        }
      }
    }

    // Decrement for removed references
    if (removed.length > 0) {
      for (const id of removed) {
        const { data: current } = await supabase
          .from('media_file')
          .select('reference_count')
          .eq('id', id)
          .single();

        if (current) {
          await supabase
            .from('media_file')
            .update({ reference_count: Math.max(0, (current.reference_count || 0) - 1) })
            .eq('id', id);
        }
      }
    }
  } catch (error) {
    console.error('Failed to update media reference counts:', error);
  }
}
