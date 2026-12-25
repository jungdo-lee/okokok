export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import crypto from 'crypto';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder_id = formData.get('folder_id') as string | null;
    const alt_text = formData.get('alt_text') as string | null;

    if (!file) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 선택해주세요.' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 크기는 10MB를 초과할 수 없습니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();
    const originalName = file.name;
    const contentType = file.type;
    const buffer = Buffer.from(await file.arrayBuffer());

    // Determine folder path
    let folderPath = '';
    if (folder_id) {
      const { data: folder } = await supabase
        .from('media_folder')
        .select('path')
        .eq('id', folder_id)
        .single();

      if (!folder) {
        return NextResponse.json<ApiResponse>({ success: false, error: '폴더를 찾을 수 없습니다.' }, { status: 404 });
      }
      // Remove leading slash for storage path
      folderPath = folder.path.replace(/^\//, '');
    }

    const uuid = crypto.randomUUID();
    // Use only extension from original name to avoid non-ASCII/space issues in storage keys
    const ext = originalName.includes('.') ? originalName.substring(originalName.lastIndexOf('.')) : '';
    const storagePath = folderPath
      ? `${folderPath}/${uuid}${ext}`
      : `${uuid}${ext}`;

    // Upload to Supabase Storage
    const { error: uploadError } = await supabase.storage
      .from('media')
      .upload(storagePath, buffer, { contentType });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 업로드 실패' }, { status: 500 });
    }

    // Get public URL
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

        // Generate thumbnail
        const thumbBuffer = await sharp(buffer)
          .resize(300, 300, { fit: 'inside' })
          .webp()
          .toBuffer();

        const thumbPath = folderPath
          ? `${folderPath}/${uuid}_thumb.webp`
          : `${uuid}_thumb.webp`;
        const { error: thumbError } = await supabase.storage
          .from('media')
          .upload(thumbPath, thumbBuffer, { contentType: 'image/webp' });

        if (!thumbError) {
          thumbnailUrl = supabase.storage.from('media').getPublicUrl(thumbPath).data.publicUrl;
        }
      } catch (imgErr) {
        console.error('Image processing error:', imgErr);
        // Continue without thumbnail — not a critical failure
      }
    }

    // Create media_file record
    const { data: created, error: dbError } = await supabase
      .from('media_file')
      .insert({
        folder_id: folder_id || null,
        original_name: originalName,
        storage_path: storagePath,
        public_url: publicUrl,
        thumbnail_url: thumbnailUrl,
        mime_type: contentType,
        file_size: file.size,
        width,
        height,
        alt_text: alt_text || null,
        tags: [],
        reference_count: 0,
        uploaded_by: user.id,
      })
      .select('*')
      .single();

    if (dbError) {
      console.error('Media file record create error:', dbError);
      // Attempt to clean up uploaded file
      await supabase.storage.from('media').remove([storagePath]);
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 정보 저장 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPLOAD_MEDIA,
      target_type: 'media_file',
      target_id: created.id,
      target_label: originalName,
      after: {
        original_name: originalName,
        storage_path: storagePath,
        mime_type: contentType,
        file_size: file.size,
        folder_id: folder_id || null,
      },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: created }, { status: 201 });
  } catch (err) {
    console.error('File upload error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
