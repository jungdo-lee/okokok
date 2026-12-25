export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { hashPassword } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';
import { sendNotification } from '@/lib/notification/service';

interface RegisterRequest {
  login_id: string;
  password: string;
  name: string;
  email?: string;
  phone?: string;
  department?: string;
  requested_role_id?: string;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createAdminSupabaseClient();
    const body: RegisterRequest = await request.json();

    // Validate required fields
    if (!body.login_id || body.login_id.length < 4) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Login ID must be at least 4 characters',
        },
        { status: 400 }
      );
    }

    if (!body.password || body.password.length < 8) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Password must be at least 8 characters',
        },
        { status: 400 }
      );
    }

    if (!body.name || body.name.length < 2) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Name must be at least 2 characters',
        },
        { status: 400 }
      );
    }

    // Check duplicate login_id
    const { data: existingLoginId } = await supabase
      .from('admin')
      .select('id')
      .eq('login_id', body.login_id)
      .single();

    if (existingLoginId) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Login ID already exists',
        },
        { status: 409 }
      );
    }

    // Check duplicate email if provided
    if (body.email) {
      const { data: existingEmail } = await supabase
        .from('admin')
        .select('id')
        .eq('email', body.email)
        .single();

      if (existingEmail) {
        return NextResponse.json<ApiResponse>(
          {
            success: false,
            error: 'Email already exists',
          },
          { status: 409 }
        );
      }
    }

    // Rate limiting: check registration attempts from this IP in the last hour
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    const { data: recentAttempts, error: rateLimitError } = await supabase
      .from('admin_registration_log')
      .select('id')
      .eq('ip_address', ip)
      .gte('created_at', oneHourAgo);

    if (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError);
    }

    if (recentAttempts && recentAttempts.length >= 5) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Too many registration attempts. Please try again later.',
        },
        { status: 429 }
      );
    }

    // Hash password
    const password_hash = await hashPassword(body.password);

    // Insert admin
    const { data: newAdmin, error: insertError } = await supabase
      .from('admin')
      .insert({
        login_id: body.login_id,
        password_hash,
        name: body.name,
        email: body.email || null,
        phone: body.phone || null,
        memo: body.department || null,
        status: 'pending_approval',
        role_id: null,
        requested_role_id: body.requested_role_id || null,
        failed_login_count: 0,
      })
      .select('id')
      .single();

    if (insertError || !newAdmin) {
      console.error('Admin insert error:', insertError);
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Failed to create admin account',
        },
        { status: 500 }
      );
    }

    // Insert admin_registration_log
    const { error: logError } = await supabase
      .from('admin_registration_log')
      .insert({
        admin_id: newAdmin.id,
        action: 'REGISTER',
        from_status: null,
        to_status: 'pending_approval',
        ip_address: ip,
      });

    if (logError) {
      console.error('Registration log error:', logError);
      // Non-critical error, continue
    }

    // Notify SUPERADMINs about new registration
    sendNotification({
      event_type: 'ADMIN_REGISTERED',
      title: '새 관리자 가입 신청',
      body: `${body.name}님이 관리자 가입을 신청했습니다.`,
      link: '/registrations',
      metadata: { admin_id: newAdmin.id, admin_name: body.name, login_id: body.login_id },
    }).catch(() => {});

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Registration successful. Your account is pending approval.',
    });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: 'An unexpected error occurred',
      },
      { status: 500 }
    );
  }
}
