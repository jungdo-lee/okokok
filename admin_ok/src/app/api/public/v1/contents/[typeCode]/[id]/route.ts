export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { authenticatePublicApi } from '@/lib/public-api/middleware';
import { checkRateLimit } from '@/lib/public-api/rate-limiter';
import { checkScope } from '@/lib/public-api/scope-check';
import { applyCors, handleCorsOptions, checkCorsOrigin } from '@/lib/public-api/cors';
import { transformContentResponse, extractMediaIds } from '@/lib/public-api/response-transform';
import { setCacheHeaders, setETag, checkConditionalRequest, notModifiedResponse } from '@/lib/public-api/cache-headers';
import { logApiUsage } from '@/lib/public-api/usage-logger';

export async function OPTIONS(request: NextRequest) {
  const { context } = await authenticatePublicApi(request);
  const origins = context.apiKey?.allowed_origins || [];
  return handleCorsOptions(request, origins);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ typeCode: string; id: string }> }
) {
  const startTime = Date.now();
  try {
    const { typeCode, id } = await params;
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get('locale') || null;

    // 1. Authenticate
    const { context, errorResponse } = await authenticatePublicApi(request);
    if (errorResponse) return errorResponse;

    // 2. CORS check
    if (context.apiKey && !checkCorsOrigin(request, context.apiKey.allowed_origins)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Origin not allowed.' },
        { status: 403 }
      );
    }

    // 3. Rate limiting
    if (context.apiKey) {
      const rateResult = await checkRateLimit(context.apiKey.id, {
        perMinute: context.apiKey.rate_limit_per_minute,
        perDay: context.apiKey.rate_limit_per_day,
      });
      if (!rateResult.allowed) {
        const res = NextResponse.json<ApiResponse>(
          { success: false, error: 'Rate limit exceeded.' },
          { status: 429 }
        );
        if (rateResult.retryAfter) {
          res.headers.set('Retry-After', String(rateResult.retryAfter));
        }
        return res;
      }
    }

    // 4. Scope check
    if (!checkScope(context.apiKey, typeCode)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Access to this content type is not allowed by your API key scope.' },
        { status: 403 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Find content type by code
    const { data: contentType } = await supabase
      .from('content_type')
      .select('id, name, code, field_schema')
      .eq('code', typeCode)
      .eq('is_active', true)
      .single();

    if (!contentType) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Content type not found' },
        { status: 404 }
      );
    }

    const fieldSchema = (contentType.field_schema || []) as { name: string; type: string }[];

    // Fetch content
    let query = supabase
      .from('content')
      .select('id, data, status, created_at, updated_at')
      .eq('id', id)
      .eq('content_type_id', contentType.id);

    if (!context.isTestMode) {
      query = query.eq('status', 'published');
    }

    const { data: content, error } = await query.single();

    if (error || !content) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Content not found or not published' },
        { status: 404 }
      );
    }

    let responseData = content as Record<string, unknown>;

    // If locale specified, merge locale data
    if (locale && locale !== 'ko') {
      const { data: localeData } = await supabase
        .from('content_locale')
        .select('data')
        .eq('content_id', id)
        .eq('locale', locale)
        .eq('translation_status', 'COMPLETE')
        .single();

      if (localeData) {
        responseData = {
          ...responseData,
          data: { ...(responseData.data as Record<string, unknown>), ...(localeData.data as Record<string, unknown>) },
        };
      }
    }

    // Transform media fields
    const mediaIds = extractMediaIds([responseData], fieldSchema);
    let mediaFiles: { id: string; file_url: string; file_name: string; file_size: number; mime_type: string; width?: number; height?: number; alt_text?: string }[] = [];
    if (mediaIds.length > 0) {
      const { data: media } = await supabase
        .from('media_file')
        .select('id, file_url:public_url, file_name, file_size, mime_type, width, height, alt_text')
        .in('id', mediaIds);
      mediaFiles = (media || []) as typeof mediaFiles;
    }

    responseData = transformContentResponse(responseData, fieldSchema, mediaFiles);

    // Check conditional request
    if (checkConditionalRequest(request, responseData, responseData.updated_at as string)) {
      return notModifiedResponse();
    }

    const res = NextResponse.json<ApiResponse>({ success: true, data: responseData });

    setCacheHeaders(res, responseData.updated_at as string, 300);
    setETag(res, responseData);

    const origins = context.apiKey?.allowed_origins || [];
    applyCors(res, request, origins);

    if (context.apiKey) {
      logApiUsage({
        apiKeyId: context.apiKey.id,
        endpoint: `/api/public/v1/contents/${typeCode}/${id}`,
        method: 'GET',
        statusCode: 200,
        responseTimeMs: Date.now() - startTime,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
      });
    }

    return res;
  } catch (err) {
    console.error('Public content detail error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
