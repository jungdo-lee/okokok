import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify, SignJWT } from 'jose';

const PUBLIC_ROUTES = ['/login', '/register'];
const accessSecret = new TextEncoder().encode(process.env.JWT_SECRET!);
const refreshSecret = new TextEncoder().encode(process.env.JWT_REFRESH_SECRET!);

function addCorsHeaders(response: NextResponse, origin: string | null) {
  response.headers.set('Access-Control-Allow-Origin', origin || '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, X-Api-Key, X-Subscriber-Id');
  response.headers.set('Access-Control-Max-Age', '86400');
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // CORS for public API routes
  if (pathname.startsWith('/api/public')) {
    const origin = request.headers.get('Origin');

    if (request.method === 'OPTIONS') {
      return addCorsHeaders(new NextResponse(null, { status: 204 }), origin);
    }

    const response = NextResponse.next();
    return addCorsHeaders(response, origin);
  }

  // Skip other API routes and static files
  if (pathname.startsWith('/api') || pathname.startsWith('/_next') || pathname.includes('.')) {
    return NextResponse.next();
  }

  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname === route);
  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;

  // Verify access token
  let isAuthenticated = false;
  let needsRefresh = false;

  if (accessToken) {
    try {
      await jwtVerify(accessToken, accessSecret);
      isAuthenticated = true;
    } catch {
      needsRefresh = true;
    }
  } else {
    needsRefresh = true;
  }

  // Try refresh token if access token is expired
  if (needsRefresh && refreshToken) {
    try {
      const { payload } = await jwtVerify(refreshToken, refreshSecret);
      const userId = payload.sub as string;

      // Fetch admin info via Supabase REST API
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

      const res = await fetch(
        `${supabaseUrl}/rest/v1/admin?id=eq.${userId}&select=*,role:role_id(name)`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
        }
      );

      if (res.ok) {
        const data = await res.json();
        if (data.length > 0 && data[0].status === 'active') {
          const admin = data[0];
          const newAccessToken = await new SignJWT({
            sub: admin.id,
            login_id: admin.login_id,
            name: admin.name,
            role: admin.role.name,
            role_id: admin.role_id,
          })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('15m')
            .sign(accessSecret);

          const response = NextResponse.next();
          response.cookies.set('access_token', newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 15 * 60,
          });
          return response;
        }
      }
    } catch {
      // Refresh failed, proceed as unauthenticated
    }
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated && !needsRefresh && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (!isAuthenticated && needsRefresh && !isPublicRoute) {
    // Refresh failed or no refresh token
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('access_token');
    response.cookies.delete('refresh_token');
    return response;
  }

  // Redirect authenticated users away from login
  if (isAuthenticated && isPublicRoute) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
