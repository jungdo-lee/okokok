export interface MediaFolder {
  id: string;
  parent_id: string | null;
  name: string;
  path: string;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  children?: MediaFolder[];
}

export interface MediaFile {
  id: string;
  folder_id: string | null;
  original_name: string;
  storage_path: string;
  public_url: string;
  thumbnail_url: string | null;
  mime_type: string;
  file_size: number;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  tags: string[];
  reference_count: number;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
  uploader?: { name: string } | null;
}

export interface MediaFileCreateInput {
  folder_id?: string | null;
  original_name: string;
  storage_path: string;
  public_url: string;
  thumbnail_url?: string | null;
  mime_type: string;
  file_size: number;
  width?: number | null;
  height?: number | null;
  alt_text?: string;
  tags?: string[];
}

export interface StorageStats {
  total_files: number;
  total_size: number;
  by_mime_type: { mime_type: string; count: number; size: number }[];
  monthly_uploads: { month: string; count: number; size: number }[];
}

export interface MediaPickerResult {
  id: string;
  public_url: string;
  original_name: string;
  thumbnail_url: string | null;
}
