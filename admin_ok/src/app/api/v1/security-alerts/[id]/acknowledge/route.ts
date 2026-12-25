export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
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

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/security-alerts'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '보안 알림 확인 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const alertId = parseInt(id);

    if (isNaN(alertId)) {
      return NextResponse.json<ApiResponse>({ success: false, error: '올바르지 않은 알림 ID입니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Check if alert exists
    const { data: existingAlert, error: fetchError } = await supabase
      .from('security_alert')
      .select('*')
      .eq('id', alertId)
      .single();

    if (fetchError || !existingAlert) {
      console.error('Security alert not found:', fetchError);
      return NextResponse.json<ApiResponse>({ success: false, error: '보안 알림을 찾을 수 없습니다.' }, { status: 404 });
    }

    if (existingAlert.is_acknowledged) {
      return NextResponse.json<ApiResponse>({ success: false, error: '이미 확인된 알림입니다.' }, { status: 400 });
    }

    // Update alert
    const { data, error } = await supabase
      .from('security_alert')
      .update({
        is_acknowledged: true,
        acknowledged_by: user.id,
        acknowledged_at: new Date().toISOString(),
      })
      .eq('id', alertId)
      .select()
      .single();

    if (error) {
      console.error('Acknowledge security alert error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '보안 알림 확인 실패' }, { status: 500 });
    }

    // Log activity
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.ACKNOWLEDGE_ALERT,
      target_type: 'security_alert',
      target_id: String(alertId),
      target_label: existingAlert.title,
    });

    return NextResponse.json<ApiResponse<SecurityAlert>>({ success: true, data });
  } catch (err) {
    console.error('Acknowledge security alert error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
