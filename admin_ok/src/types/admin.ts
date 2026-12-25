import { Role } from './role';
import { AdminStatus, LoginLogStatus } from './index';

export interface Admin {
  id: string;
  login_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role_id: string | null;
  role?: Role;
  status: AdminStatus;
  failed_login_count: number;
  last_login_at: string | null;
  locked_at: string | null;
  memo: string | null;
  requested_role_id: string | null;
  requested_role?: Role;
  rejection_reason: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
}

export interface AdminCreateInput {
  login_id: string;
  password: string;
  name: string;
  email?: string;
  phone?: string;
  role_id: string;
  memo?: string;
}

export interface AdminUpdateInput {
  name?: string;
  email?: string;
  phone?: string;
  role_id?: string;
  status?: AdminStatus;
  memo?: string;
  password?: string;
}

export interface AdminRegisterInput {
  login_id: string;
  password: string;
  name: string;
  email?: string;
  phone?: string;
  department?: string;
  requested_role_id?: string;
}

export interface AdminRegistrationLog {
  id: number;
  admin_id: string;
  action: string;
  from_status: string | null;
  to_status: string;
  processed_by: string | null;
  reason: string | null;
  ip_address: string | null;
  created_at: string;
  processor?: { name: string } | null;
}

export interface AdminListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: AdminStatus;
  role_id?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface AdminListResponse {
  data: Admin[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface LoginLog {
  id: string;
  admin_id: string | null;
  login_id: string;
  ip_address: string | null;
  user_agent: string | null;
  status: LoginLogStatus;
  failure_reason: string | null;
  created_at: string;
  admin?: Pick<Admin, 'name'>;
}

export interface LoginLogListParams {
  page?: number;
  limit?: number;
  login_id?: string;
  status?: LoginLogStatus;
  start_date?: string;
  end_date?: string;
}

export interface LoginLogListResponse {
  data: LoginLog[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ActivityLog {
  id: string;
  admin_id: string | null;
  admin_name: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  target_label: string | null;
  details: ActivityLogDetails | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface ActivityLogDetails {
  action_label?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  changed_fields?: string[];
  metadata?: Record<string, unknown>;
}

export interface ActivityLogListResponse {
  data: ActivityLog[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
