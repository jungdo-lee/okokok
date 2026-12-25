export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { AUTH } from '@/constants';
import { ApiResponse } from '@/types/auth';

export async function POST() {
  const response = NextResponse.json<ApiResponse>({
    success: true,
    message: '로그아웃 되었습니다.',
  });

  response.cookies.set(AUTH.ACCESS_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  response.cookies.set(AUTH.REFRESH_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
