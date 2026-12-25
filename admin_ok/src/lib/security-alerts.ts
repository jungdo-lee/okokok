import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { AlertSeverity } from '@/types/dashboard';
import { sendNotification } from '@/lib/notification/service';

interface CreateAlertParams {
  alert_code: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  related_admin_id?: string;
  detail?: Record<string, unknown>;
}

export async function createSecurityAlert(params: CreateAlertParams) {
  const supabase = createAdminSupabaseClient();
  await supabase.from('security_alert').insert({
    alert_code: params.alert_code,
    severity: params.severity,
    title: params.title,
    message: params.message,
    related_admin_id: params.related_admin_id || null,
    detail: params.detail || {},
  });

  // Send notification to SUPERADMINs
  sendNotification({
    event_type: 'SECURITY_ALERT',
    title: `[보안] ${params.title}`,
    body: params.message,
    link: '/',
    metadata: { alert_code: params.alert_code, severity: params.severity, ...params.detail },
  }).catch(() => {});
}

export async function checkLoginFailBurst(adminId: string, loginId: string, failCount: number) {
  if (failCount >= 5) {
    await createSecurityAlert({
      alert_code: 'LOGIN_FAIL_BURST',
      severity: 'high',
      title: '로그인 실패 반복',
      message: `관리자 "${loginId}"의 로그인이 ${failCount}회 연속 실패했습니다.`,
      related_admin_id: adminId,
      detail: { login_id: loginId, fail_count: failCount },
    });
  }
}

export async function checkOffHoursLogin(adminId: string, adminName: string) {
  const hour = new Date().getHours();
  if (hour >= 22 || hour < 6) {
    await createSecurityAlert({
      alert_code: 'OFF_HOURS_LOGIN',
      severity: 'medium',
      title: '업무시간 외 로그인',
      message: `관리자 "${adminName}"이(가) 업무시간 외(${hour}시)에 로그인했습니다.`,
      related_admin_id: adminId,
      detail: { admin_name: adminName, hour },
    });
  }
}
