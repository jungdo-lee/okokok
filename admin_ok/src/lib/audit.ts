import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ActivityAction, LoginLogStatus } from '@/types';
import { ACTION_LABELS } from '@/constants';

export async function logLogin(params: {
  admin_id?: string;
  login_id: string;
  ip_address?: string;
  user_agent?: string;
  status: LoginLogStatus;
  failure_reason?: string;
}) {
  const supabase = createAdminSupabaseClient();
  await supabase.from('admin_login_log').insert({
    admin_id: params.admin_id || null,
    login_id: params.login_id,
    ip_address: params.ip_address || null,
    user_agent: params.user_agent || null,
    status: params.status,
    failure_reason: params.failure_reason || null,
  });
}

export interface LogActivityParams {
  admin_id: string;
  admin_name: string;
  action: ActivityAction;
  target_type?: string;
  target_id?: string;
  target_label?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  details?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
}

function computeChangedFields(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
): string[] {
  const allKeys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  const changed: string[] = [];
  for (const key of allKeys) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      changed.push(key);
    }
  }
  return changed;
}

export async function logActivity(params: LogActivityParams) {
  const details: Record<string, unknown> = {
    action_label: ACTION_LABELS[params.action] || params.action,
  };

  if (params.before) details.before = params.before;
  if (params.after) details.after = params.after;
  if (params.before && params.after) {
    details.changed_fields = computeChangedFields(params.before, params.after);
  }
  if (params.details) details.metadata = params.details;

  const supabase = createAdminSupabaseClient();
  await supabase.from('admin_activity_log').insert({
    admin_id: params.admin_id,
    admin_name: params.admin_name,
    action: params.action,
    target_type: params.target_type || null,
    target_id: params.target_id || null,
    target_label: params.target_label || null,
    details,
    ip_address: params.ip_address || null,
    user_agent: params.user_agent || null,
  });
}
