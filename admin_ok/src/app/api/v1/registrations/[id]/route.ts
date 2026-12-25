export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (!(await hasMenuPermission(user, '/admin-registrations'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { id } = await params;

    const supabase = createAdminSupabaseClient();

    // Fetch admin details
    const { data: admin, error: adminError } = await supabase
      .from('admin')
      .select(
        `
        *,
        requested_role:requested_role_id(id, name),
        approver:approved_by(name)
      `
      )
      .eq('id', id)
      .single();

    if (adminError) {
      console.error('Error fetching admin:', adminError);
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Admin not found' },
        { status: 404 }
      );
    }

    // Fetch registration logs
    const { data: logs, error: logsError } = await supabase
      .from('admin_registration_log')
      .select(
        `
        *,
        processor:processed_by(name)
      `
      )
      .eq('admin_id', id)
      .order('created_at', { ascending: false });

    if (logsError) {
      console.error('Error fetching registration logs:', logsError);
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to fetch registration logs' },
        { status: 500 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        admin,
        logs: logs || [],
      },
    });
  } catch (error) {
    console.error('Unexpected error in GET /api/v1/registrations/[id]:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
