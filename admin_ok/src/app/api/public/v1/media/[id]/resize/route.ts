export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { authenticatePublicApi } from '@/lib/public-api/middleware';
import { checkRateLimit } from '@/lib/public-api/rate-limiter';
import { applyCors, handleCorsOptions } from '@/lib/public-api/cors';
import { logApiUsage } from '@/lib/public-api/usage-logger';
import sharp from 'sharp';

export async function OPTIONS(request: NextRequest) {
  const { context } = await authenticatePublicApi(request);
  const origins = context.apiKey?.allowed_origins || [];
  return handleCorsOptions(request, origins);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const startTime = Date.now();

  try {
    // Authenticate
    const { context, errorResponse } = await authenticatePublicApi(request);
    if (errorResponse) return errorResponse;

    // Rate limit (if authenticated with key)
    if (context.apiKey) {
      const rateResult = await checkRateLimit(context.apiKey.id, {
        perMinute: context.apiKey.rate_limit_per_minute,
        perDay: context.apiKey.rate_limit_per_day,
      });
      if (!rateResult.allowed) {
        const res = NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
        if (rateResult.retryAfter) res.headers.set('Retry-After', String(rateResult.retryAfter));
        return res;
      }
    }

    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const w = parseInt(searchParams.get('w') || '0');
    const h = parseInt(searchParams.get('h') || '0');
    const fit = (searchParams.get('fit') || 'cover') as 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
    const format = searchParams.get('format') || 'webp';
    const quality = Math.min(100, Math.max(1, parseInt(searchParams.get('q') || '80')));

    if (!w && !h) {
      return NextResponse.json({ error: 'Width (w) or height (h) parameter required' }, { status: 400 });
    }

    if (w > 3000 || h > 3000) {
      return NextResponse.json({ error: 'Maximum dimension is 3000px' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    const { data: file } = await supabase
      .from('media_file')
      .select('public_url, mime_type, storage_path')
      .eq('id', id)
      .single();

    if (!file || !file.mime_type.startsWith('image/')) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 });
    }

    const imageResponse = await fetch(file.public_url);
    if (!imageResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch image' }, { status: 500 });
    }

    const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());

    let pipeline = sharp(imageBuffer);

    if (w || h) {
      pipeline = pipeline.resize({
        width: w || undefined,
        height: h || undefined,
        fit,
        withoutEnlargement: true,
      });
    }

    const formatMap: Record<string, string> = { webp: 'webp', jpeg: 'jpeg', jpg: 'jpeg', png: 'png', avif: 'avif' };
    const outputFormat = formatMap[format] || 'webp';

    if (outputFormat === 'webp') pipeline = pipeline.webp({ quality });
    else if (outputFormat === 'jpeg') pipeline = pipeline.jpeg({ quality });
    else if (outputFormat === 'png') pipeline = pipeline.png();
    else if (outputFormat === 'avif') pipeline = pipeline.avif({ quality });

    const outputBuffer = await pipeline.toBuffer();

    const contentTypeMap: Record<string, string> = {
      webp: 'image/webp',
      jpeg: 'image/jpeg',
      png: 'image/png',
      avif: 'image/avif',
    };

    const response = new NextResponse(new Uint8Array(outputBuffer), {
      headers: {
        'Content-Type': contentTypeMap[outputFormat] || 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Length': String(outputBuffer.length),
      },
    });

    applyCors(response, request, context.apiKey?.allowed_origins || []);

    if (context.apiKey) {
      logApiUsage({
        apiKeyId: context.apiKey.id,
        endpoint: `/api/public/v1/media/${id}/resize`,
        method: 'GET',
        statusCode: 200,
        responseTimeMs: Date.now() - startTime,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
        userAgent: request.headers.get('user-agent'),
      });
    }

    return response;
  } catch (err) {
    console.error('Image resize error:', err);
    return NextResponse.json({ error: 'Image processing failed' }, { status: 500 });
  }
}
