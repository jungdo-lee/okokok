interface FieldSchema {
  name: string;
  type: string;
  [key: string]: unknown;
}

interface MediaFile {
  id: string;
  file_url: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  width?: number;
  height?: number;
  alt_text?: string;
}

export function transformContentResponse(
  content: Record<string, unknown>,
  fieldSchema: FieldSchema[],
  mediaFiles?: MediaFile[]
): Record<string, unknown> {
  const data = content.data as Record<string, unknown> | undefined;
  if (!data) return content;

  const mediaMap = new Map<string, MediaFile>();
  if (mediaFiles) {
    for (const f of mediaFiles) {
      mediaMap.set(f.id, f);
    }
  }

  const transformed: Record<string, unknown> = { ...data };

  for (const field of fieldSchema) {
    const value = data[field.name];
    if (value === undefined || value === null) continue;

    if (field.type === 'image' && typeof value === 'string') {
      const media = mediaMap.get(value);
      if (media) {
        transformed[field.name] = {
          id: media.id,
          url: media.file_url,
          width: media.width || null,
          height: media.height || null,
          alt: media.alt_text || null,
        };
      }
    } else if (field.type === 'file' && typeof value === 'string') {
      const media = mediaMap.get(value);
      if (media) {
        transformed[field.name] = {
          id: media.id,
          url: media.file_url,
          filename: media.file_name,
          size: media.file_size,
          mime_type: media.mime_type,
        };
      }
    }
  }

  return {
    ...content,
    data: transformed,
  };
}

/**
 * Extract media IDs from content data based on field schema
 */
export function extractMediaIds(
  contents: Record<string, unknown>[],
  fieldSchema: FieldSchema[]
): string[] {
  const mediaFields = fieldSchema.filter(f => f.type === 'image' || f.type === 'file');
  if (mediaFields.length === 0) return [];

  const ids = new Set<string>();

  for (const content of contents) {
    const data = content.data as Record<string, unknown> | undefined;
    if (!data) continue;

    for (const field of mediaFields) {
      const value = data[field.name];
      if (typeof value === 'string' && value) {
        ids.add(value);
      }
    }
  }

  return Array.from(ids);
}
