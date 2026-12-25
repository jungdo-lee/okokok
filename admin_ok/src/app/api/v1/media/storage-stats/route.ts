export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';

function getMimeCategory(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (
    mimeType.startsWith('application/pdf') ||
    mimeType.startsWith('application/msword') ||
    mimeType.startsWith('application/vnd.') ||
    mimeType.startsWith('text/')
  ) return 'document';
  return 'other';
}

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const supabase = createAdminSupabaseClient();

    // Fetch all media files
    const { data: files, error } = await supabase
      .from('media_file')
      .select('file_size, mime_type, created_at');

    if (error) {
      console.error('Storage stats error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '저장소 통계 조회 실패' }, { status: 500 });
    }

    const allFiles = files || [];

    // Totals
    const totalFiles = allFiles.length;
    const totalSize = allFiles.reduce((sum, f) => sum + (f.file_size || 0), 0);

    // Group by mime type category
    const byType: Record<string, { count: number; size: number }> = {
      image: { count: 0, size: 0 },
      video: { count: 0, size: 0 },
      document: { count: 0, size: 0 },
      other: { count: 0, size: 0 },
    };

    for (const file of allFiles) {
      const category = getMimeCategory(file.mime_type || '');
      byType[category].count += 1;
      byType[category].size += file.file_size || 0;
    }

    // Group by month for monthly uploads
    const byMonth: Record<string, { count: number; size: number }> = {};

    for (const file of allFiles) {
      const date = new Date(file.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!byMonth[monthKey]) {
        byMonth[monthKey] = { count: 0, size: 0 };
      }
      byMonth[monthKey].count += 1;
      byMonth[monthKey].size += file.file_size || 0;
    }

    // Sort monthly data by key
    const monthlyUploads = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, stats]) => ({ month, ...stats }));

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        totalFiles,
        totalSize,
        byType,
        monthlyUploads,
      },
    });
  } catch (err) {
    console.error('Storage stats error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
