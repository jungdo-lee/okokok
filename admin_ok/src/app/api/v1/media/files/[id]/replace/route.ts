export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ id: string }> };

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    // Get current file record
    const { data: file } = await supabase
      .from('media_file')
      .select('*')
      .eq('id', id)
      .single();

    if (!file) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 찾을 수 없습니다.' }, { status: 404 });
    }

    const formData = await request.formData();
    const newFile = formData.get('file') as File | null;

    if (!newFile) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 선택해주세요.' }, { status: 400 });
    }

    if (newFile.size > MAX_FILE_SIZE) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 크기는 10MB를 초과할 수 없습니다.' }, { status: 400 });
    }

    const contentType = newFile.type;
    const buffer = Buffer.from(await newFile.arrayBuffer());
    const storagePath = file.storage_path;

    // Delete old file from storage
    await supabase.storage.from('media').remove([storagePath]);

    // Delete old thumbnail if exists
    if (file.thumbnail_url) {
      const thumbPath = `${storagePath}_thumb.webp`;
      await supabase.storage.from('media').remove([thumbPath]);
    }

    // Upload new file to same storage path
    const { error: uploadError } = await supabase.storage
      .from('media')
      .upload(storagePath, buffer, { contentType, upsert: true });

    if (uploadError) {
      console.error('Storage replace error:', uploadError);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 교체 실패' }, { status: 500 });
    }

    // Get new public URL
    const publicUrl = supabase.storage.from('media').getPublicUrl(storagePath).data.publicUrl;

    // Process image metadata and thumbnail
    let width: number | null = null;
    let height: number | null = null;
    let thumbnailUrl: string | null = null;

    if (contentType.startsWith('image/')) {
      try {
        const sharp = (await import('sharp')).default;
        const metadata = await sharp(buffer).metadata();
        width = metadata.width || null;
        height = metadata.height || null;

        // Generate new thumbnail
        const thumbBuffer = await sharp(buffer)
          .resize(300, 300, { fit: 'inside' })
          .webp()
          .toBuffer();

        const thumbPath = `${storagePath}_thumb.webp`;
        const { error: thumbError } = await supabase.storage
          .from('media')
          .upload(thumbPath, thumbBuffer, { contentType: 'image/webp', upsert: true });

        if (!thumbError) {
          thumbnailUrl = supabase.storage.from('media').getPublicUrl(thumbPath).data.publicUrl;
        }
      } catch (imgErr) {
        console.error('Image processing error:', imgErr);
      }
    }

    // Update DB record
    const { data: updated, error: dbError } = await supabase
      .from('media_file')
      .update({
        mime_type: contentType,
        file_size: newFile.size,
        width,
        height,
        thumbnail_url: thumbnailUrl,
        public_url: publicUrl,
      })
      .eq('id', id)
      .select('*, uploader:uploaded_by(name)')
      .single();

    if (dbError) {
      console.error('File record update error:', dbError);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 정보 업데이트 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('File replace error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
