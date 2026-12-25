export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { authenticatePublicApi } from '@/lib/public-api/middleware';
import { checkRateLimit } from '@/lib/public-api/rate-limiter';
import { checkScope } from '@/lib/public-api/scope-check';
import { applyCors, handleCorsOptions, checkCorsOrigin } from '@/lib/public-api/cors';
import { applyFilters, applySort, selectFields } from '@/lib/public-api/query-builder';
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
  { params }: { params: Promise<{ typeCode: string }> }
) {
  const startTime = Date.now();
  try {
    const { typeCode } = await params;
    const { searchParams } = new URL(request.url);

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

    // 3. Rate limiting (only for authenticated requests)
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

    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const locale = searchParams.get('locale') || null;
    const sort = searchParams.get('sort') || null;
    const fields = searchParams.get('fields') || null;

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

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const fieldSchema = (contentType.field_schema || []) as { name: string; type: string }[];

    // Build query — TEST key sees all statuses, LIVE/anonymous only published
    let query = supabase
      .from('content')
      .select('id, data, status, created_at, updated_at', { count: 'exact' })
      .eq('content_type_id', contentType.id);

    if (!context.isTestMode) {
      query = query.eq('status', 'published');
    }

    // Apply filters
    query = applyFilters(query, searchParams, fieldSchema);

    // Apply sort
    if (sort) {
      query = applySort(query, sort);
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, count, error } = await query.range(from, to);

    if (error) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to fetch content' },
        { status: 500 }
      );
    }

    // If locale specified, try to merge locale data
    let responseData = (data || []) as Record<string, unknown>[];
    if (locale && locale !== 'ko') {
      const contentIds = responseData.map(c => c.id as string);
      if (contentIds.length > 0) {
        const { data: locales } = await supabase
          .from('content_locale')
          .select('content_id, data')
          .in('content_id', contentIds)
          .eq('locale', locale)
          .eq('translation_status', 'COMPLETE');

        if (locales) {
          const localeMap = new Map(locales.map(l => [l.content_id, l.data]));
          responseData = responseData.map(item => ({
            ...item,
            data: { ...(item.data as Record<string, unknown>), ...(localeMap.get(item.id as string) as Record<string, unknown> || {}) },
          }));
        }
      }
    }

    // Transform media fields
    const mediaIds = extractMediaIds(responseData, fieldSchema);
    let mediaFiles: { id: string; file_url: string; file_name: string; file_size: number; mime_type: string; width?: number; height?: number; alt_text?: string }[] = [];
    if (mediaIds.length > 0) {
      const { data: media } = await supabase
        .from('media_file')
        .select('id, file_url:public_url, file_name, file_size, mime_type, width, height, alt_text')
        .in('id', mediaIds);
      mediaFiles = (media || []) as typeof mediaFiles;
    }

    responseData = responseData.map(item => transformContentResponse(item, fieldSchema, mediaFiles));

    // Apply field selection
    if (fields) {
      responseData = responseData.map(item => selectFields(item, fields));
    }

    const responseBody = {
      data: responseData,
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    };

    // Check conditional request (ETag/304)
    if (checkConditionalRequest(request, responseBody)) {
      return notModifiedResponse();
    }

    const res = NextResponse.json<ApiResponse>({ success: true, data: responseBody });

    // Cache headers
    setCacheHeaders(res, null, 60);
    setETag(res, responseBody);

    // CORS headers
    const origins = context.apiKey?.allowed_origins || [];
    applyCors(res, request, origins);

    // Usage logging
    if (context.apiKey) {
      logApiUsage({
        apiKeyId: context.apiKey.id,
        endpoint: `/api/public/v1/contents/${typeCode}`,
        method: 'GET',
        statusCode: 200,
        responseTimeMs: Date.now() - startTime,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
      });
    }

    return res;
  } catch (err) {
    console.error('Public content list error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
