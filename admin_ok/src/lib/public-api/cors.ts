import { NextRequest, NextResponse } from 'next/server';

export function applyCors(
  response: NextResponse,
  request: NextRequest,
  allowedOrigins: string[]
): NextResponse {
  const origin = request.headers.get('Origin');

  if (!origin) return response;

  // If no origins configured, allow all
  if (allowedOrigins.length === 0 || allowedOrigins.includes('*')) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  } else if (allowedOrigins.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  }

  response.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, X-Api-Key');
  response.headers.set('Access-Control-Max-Age', '86400');

  return response;
}

export function handleCorsOptions(
  request: NextRequest,
  allowedOrigins: string[]
): NextResponse {
  const origin = request.headers.get('Origin');
  const response = new NextResponse(null, { status: 204 });

  if (origin) {
    if (allowedOrigins.length === 0 || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      response.headers.set('Access-Control-Allow-Origin', origin);
    }
  }

  response.headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, X-Api-Key');
  response.headers.set('Access-Control-Max-Age', '86400');

  return response;
}

export function checkCorsOrigin(
  request: NextRequest,
  allowedOrigins: string[]
): boolean {
  const origin = request.headers.get('Origin');

  // No origin header (same-origin or non-browser) — allow
  if (!origin) return true;

  // No restrictions configured
  if (allowedOrigins.length === 0 || allowedOrigins.includes('*')) return true;

  return allowedOrigins.includes(origin);
}
