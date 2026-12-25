export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';

export async function GET() {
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

    const supabase = createAdminSupabaseClient();

    const { count, error } = await supabase
      .from('admin')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending_approval');

    if (error) {
      console.error('Error counting pending registrations:', error);
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to count pending registrations' },
        { status: 500 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        count: count || 0,
      },
    });
  } catch (error) {
    console.error('Unexpected error in GET /api/v1/registrations/count:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
