export interface TrashedContent {
  id: string;
  content_type_id: string;
  status: string;
  previous_status: string;
  data: Record<string, unknown>;
  deleted_at: string;
  deleted_by: string;
  created_at: string;
  content_type?: { name: string; code: string };
  deleter?: { name: string };
  creator?: { name: string };
}

export interface TrashedMedia {
  id: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  thumbnail_url?: string;
  folder_id?: string;
  deleted_at: string;
  deleted_by: string;
  created_at: string;
  deleter?: { name: string };
  uploader?: { name: string };
  folder?: { name: string };
}

export interface TrashCount {
  contents: number;
  media: number;
}
