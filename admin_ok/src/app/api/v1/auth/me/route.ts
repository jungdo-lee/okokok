export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';
import { AuthUser } from '@/types/auth';

export async function GET() {
  const user = await getAuthUser();

  if (!user) {
    return NextResponse.json<ApiResponse>(
      { success: false, error: '인증되지 않은 사용자입니다.' },
      { status: 401 }
    );
  }

  return NextResponse.json<ApiResponse<AuthUser>>({
    success: true,
    data: user,
  });
}
