export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { verifyPassword, createAccessToken, createRefreshToken } from '@/lib/auth';
import { logLogin } from '@/lib/audit';
import { checkLoginFailBurst, checkOffHoursLogin } from '@/lib/security-alerts';
import { AUTH } from '@/constants';
import { AdminStatus, RoleName } from '@/types';
import { ApiResponse, LoginResponse } from '@/types/auth';

export async function POST(request: NextRequest) {
  try {
    const { login_id, password } = await request.json();

    if (!login_id || !password) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '아이디와 비밀번호를 입력해주세요.' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || '';

    // Find admin by login_id
    const { data: admin, error } = await supabase
      .from('admin')
      .select('*, role:role_id(id, name, level)')
      .eq('login_id', login_id)
      .single();

    if (error || !admin) {
      await logLogin({ login_id, ip_address: ip, user_agent: userAgent, status: 'failed', failure_reason: '존재하지 않는 계정' });
      return NextResponse.json<ApiResponse>(
        { success: false, error: '아이디 또는 비밀번호가 올바르지 않습니다.' },
        { status: 401 }
      );
    }

    // Check account lock
    if (admin.status === AdminStatus.LOCKED) {
      await logLogin({ admin_id: admin.id, login_id, ip_address: ip, user_agent: userAgent, status: 'locked', failure_reason: '계정 잠금 상태' });
      return NextResponse.json<ApiResponse>(
        { success: false, error: '계정이 잠겨있습니다. 관리자에게 문의하세요.' },
        { status: 403 }
      );
    }

    // Check inactive
    if (admin.status === AdminStatus.INACTIVE) {
      await logLogin({ admin_id: admin.id, login_id, ip_address: ip, user_agent: userAgent, status: 'failed', failure_reason: '비활성 계정' });
      return NextResponse.json<ApiResponse>(
        { success: false, error: '비활성 계정입니다. 관리자에게 문의하세요.' },
        { status: 403 }
      );
    }

    // Check pending approval
    if (admin.status === AdminStatus.PENDING_APPROVAL) {
      await logLogin({ admin_id: admin.id, login_id, ip_address: ip, user_agent: userAgent, status: 'failed', failure_reason: '승인 대기 계정' });
      return NextResponse.json<ApiResponse>(
        { success: false, error: '가입 승인 대기 중입니다. 관리자 승인 후 로그인할 수 있습니다.' },
        { status: 403 }
      );
    }

    // Check rejected
    if (admin.status === AdminStatus.REJECTED) {
      await logLogin({ admin_id: admin.id, login_id, ip_address: ip, user_agent: userAgent, status: 'failed', failure_reason: '거절된 계정' });
      return NextResponse.json<ApiResponse>(
        { success: false, error: '가입 신청이 거절되었습니다. 관리자에게 문의하세요.' },
        { status: 403 }
      );
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, admin.password_hash);
    if (!isValidPassword) {
      const newFailCount = admin.failed_login_count + 1;
      const updateData: Record<string, unknown> = { failed_login_count: newFailCount };

      // Lock account after MAX_FAILED_ATTEMPTS
      if (newFailCount >= AUTH.MAX_FAILED_ATTEMPTS) {
        updateData.status = AdminStatus.LOCKED;
        updateData.locked_at = new Date().toISOString();
      }

      await supabase.from('admin').update(updateData).eq('id', admin.id);
      // Fire security alert for repeated failures
      checkLoginFailBurst(admin.id, login_id, newFailCount).catch(() => {});
      await logLogin({
        admin_id: admin.id,
        login_id,
        ip_address: ip,
        user_agent: userAgent,
        status: newFailCount >= AUTH.MAX_FAILED_ATTEMPTS ? 'locked' : 'failed',
        failure_reason: `비밀번호 불일치 (${newFailCount}/${AUTH.MAX_FAILED_ATTEMPTS})`,
      });

      const remaining = AUTH.MAX_FAILED_ATTEMPTS - newFailCount;
      const errorMsg = remaining > 0
        ? `비밀번호가 올바르지 않습니다. (${remaining}회 남음)`
        : '로그인 시도 횟수를 초과하여 계정이 잠겼습니다.';

      return NextResponse.json<ApiResponse>(
        { success: false, error: errorMsg },
        { status: 401 }
      );
    }

    // Successful login - reset fail count, update last_login
    await supabase.from('admin').update({
      failed_login_count: 0,
      last_login_at: new Date().toISOString(),
    }).eq('id', admin.id);

    const authUser = {
      id: admin.id,
      login_id: admin.login_id,
      name: admin.name,
      role: admin.role.name as RoleName,
      role_id: admin.role_id,
    };

    const accessToken = await createAccessToken(authUser);
    const refreshToken = await createRefreshToken(admin.id);

    await logLogin({ admin_id: admin.id, login_id, ip_address: ip, user_agent: userAgent, status: 'success' });
    // Fire security alert for off-hours login
    checkOffHoursLogin(admin.id, admin.name).catch(() => {});

    const response = NextResponse.json<ApiResponse<LoginResponse>>({
      success: true,
      data: { user: authUser, message: '로그인 성공' },
    });

    response.cookies.set(AUTH.ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: AUTH.ACCESS_TOKEN_MAX_AGE,
    });

    response.cookies.set(AUTH.REFRESH_TOKEN_COOKIE, refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: AUTH.REFRESH_TOKEN_MAX_AGE,
    });

    return response;
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    const errorStack = err instanceof Error ? err.stack : undefined;
    console.error('Login error:', errorMessage, errorStack);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '로그인 처리 중 오류가 발생했습니다.', ...(process.env.NODE_ENV !== 'production' ? { debug: errorMessage } : {}) },
      { status: 500 }
    );
  }
}
