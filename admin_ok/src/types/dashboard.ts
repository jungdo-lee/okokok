export interface DashboardSummary {
  total_contents: number;
  published_contents: number;
  draft_contents: number;
  contents_change_percent: number;
  today_activities: number;
  today_logins: number;
  total_storage_bytes: number;
  active_admins: number;
}

export interface ContentStats {
  type_name: string;
  content_type_id: string;
  draft: number;
  published: number;
  archived: number;
}

export interface ContentTrend {
  date: string;
  created: number;
  published: number;
}

export interface AdminRanking {
  admin_id: string;
  admin_name: string;
  create_count: number;
  update_count: number;
  delete_count: number;
  total: number;
}

export interface ActivityHeatmapData {
  day: number; // 0=Sun, 1=Mon, ..., 6=Sat
  hour: number; // 0-23
  count: number;
}

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface SecurityAlert {
  id: number;
  alert_code: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  related_admin_id: string | null;
  detail: Record<string, unknown>;
  is_acknowledged: boolean;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  created_at: string;
}
