export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { PAGINATION } from '@/constants';
import { ApiResponse } from '@/types/auth';

interface SecurityAlert {
  id: number;
  alert_code: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  message: string;
  related_admin_id: number | null;
  detail: Record<string, unknown> | null;
  is_acknowledged: boolean;
  acknowledged_by: number | null;
  acknowledged_at: string | null;
  created_at: string;
}

interface SecurityAlertListResponse {
  data: SecurityAlert[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

interface CreateSecurityAlertRequest {
  alert_code: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  message: string;
  related_admin_id?: number;
  detail?: Record<string, unknown>;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/security-alerts'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '보안 알림 조회 권한이 없습니다.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(PAGINATION.MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT))));
    const severity = searchParams.get('severity') || '';
    const acknowledgedParam = searchParams.get('acknowledged');

    const supabase = createAdminSupabaseClient();
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('security_alert')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (severity) {
      const severities = severity.split(',').map(s => s.trim()).filter(Boolean);
      if (severities.length === 1) {
        query = query.eq('severity', severities[0]);
      } else if (severities.length > 1) {
        query = query.in('severity', severities);
      }
    }

    if (acknowledgedParam !== null) {
      const isAcknowledged = acknowledgedParam === 'true';
      query = query.eq('is_acknowledged', isAcknowledged);
    }

    const { data, count, error } = await query;

    if (error) {
      console.error('Security alerts error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '보안 알림 조회 실패' }, { status: 500 });
    }

    const response: SecurityAlertListResponse = {
      data: data || [],
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit),
    };

    return NextResponse.json<ApiResponse<SecurityAlertListResponse>>({ success: true, data: response });
  } catch (err) {
    console.error('Security alerts error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateSecurityAlertRequest = await request.json();
    const { alert_code, severity, title, message, related_admin_id, detail } = body;

    if (!alert_code || !severity || !title || !message) {
      return NextResponse.json<ApiResponse>({ success: false, error: '필수 항목이 누락되었습니다.' }, { status: 400 });
    }

    const validSeverities = ['critical', 'high', 'medium', 'low'];
    if (!validSeverities.includes(severity)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '올바르지 않은 심각도입니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    const insertData: Partial<SecurityAlert> = {
      alert_code,
      severity,
      title,
      message,
      related_admin_id: related_admin_id || null,
      detail: detail || null,
      is_acknowledged: false,
      acknowledged_by: null,
      acknowledged_at: null,
    };

    const { data, error } = await supabase
      .from('security_alert')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error('Create security alert error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '보안 알림 생성 실패' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse<SecurityAlert>>({ success: true, data });
  } catch (err) {
    console.error('Create security alert error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
