export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { authenticatePublicApi } from '@/lib/public-api/middleware';
import { applyCors } from '@/lib/public-api/cors';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const { context, errorResponse } = await authenticatePublicApi(request);
    if (errorResponse) return errorResponse;

    const supabase = createAdminSupabaseClient();

    const { data: file, error } = await supabase
      .from('media_file')
      .select('id, public_url, file_name, file_size, mime_type, width, height, alt_text')
      .eq('id', id)
      .single();

    if (error || !file) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Media not found' },
        { status: 404 }
      );
    }

    const responseData = {
      id: file.id,
      url: file.public_url,
      filename: file.file_name,
      size: file.file_size,
      mime_type: file.mime_type,
      width: file.width || null,
      height: file.height || null,
      alt: file.alt_text || null,
    };

    const res = NextResponse.json<ApiResponse>({ success: true, data: responseData });
    res.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=7200');
    applyCors(res, request, context.apiKey?.allowed_origins || []);

    return res;
  } catch (err) {
    console.error('Public media metadata error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
