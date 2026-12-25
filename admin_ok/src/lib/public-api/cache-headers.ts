import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export function setCacheHeaders(
  response: NextResponse,
  updatedAt: string | null,
  cacheTtlSeconds: number
): NextResponse {
  // ETag based on response body hash
  // Cache-Control with configurable max-age
  response.headers.set(
    'Cache-Control',
    `public, s-maxage=${cacheTtlSeconds}, stale-while-revalidate=${cacheTtlSeconds * 5}`
  );

  if (updatedAt) {
    response.headers.set('Last-Modified', new Date(updatedAt).toUTCString());
  }

  return response;
}

export function setETag(response: NextResponse, data: unknown): NextResponse {
  const hash = crypto
    .createHash('md5')
    .update(JSON.stringify(data))
    .digest('hex');
  const etag = `"${hash}"`;
  response.headers.set('ETag', etag);
  return response;
}

/**
 * Check if the request has conditional headers that match.
 * Returns true if a 304 response should be sent.
 */
export function checkConditionalRequest(
  request: NextRequest,
  data: unknown,
  lastModified?: string | null
): boolean {
  // If-None-Match (ETag)
  const ifNoneMatch = request.headers.get('If-None-Match');
  if (ifNoneMatch) {
    const hash = crypto
      .createHash('md5')
      .update(JSON.stringify(data))
      .digest('hex');
    const etag = `"${hash}"`;
    if (ifNoneMatch === etag || ifNoneMatch === `W/${etag}`) {
      return true;
    }
  }

  // If-Modified-Since
  const ifModifiedSince = request.headers.get('If-Modified-Since');
  if (ifModifiedSince && lastModified) {
    const clientDate = new Date(ifModifiedSince).getTime();
    const serverDate = new Date(lastModified).getTime();
    if (serverDate <= clientDate) {
      return true;
    }
  }

  return false;
}

export function notModifiedResponse(): NextResponse {
  return new NextResponse(null, { status: 304 });
}
