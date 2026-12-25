export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';
import { PAGINATION } from '@/constants';

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(
      searchParams.get('limit') || String(PAGINATION.DEFAULT_LIMIT),
      10
    );

    const supabase = createAdminSupabaseClient();

    // Build query
    let query = supabase
      .from('admin')
      .select(
        `
        *,
        requested_role:requested_role_id(id, name)
      `,
        { count: 'exact' }
      )
      .in('status', ['pending_approval', 'active', 'rejected']);

    // Apply status filter if provided
    if (status && ['pending_approval', 'active', 'rejected'].includes(status)) {
      query = query.eq('status', status);
    }

    // Apply pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      console.error('Error fetching registrations:', error);
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to fetch registrations' },
        { status: 500 }
      );
    }

    const total = count || 0;
    const total_pages = Math.ceil(total / limit);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        data: data || [],
        total,
        page,
        limit,
        total_pages,
      },
    });
  } catch (error) {
    console.error('Unexpected error in GET /api/v1/registrations:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
