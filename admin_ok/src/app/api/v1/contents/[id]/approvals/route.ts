export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

export async function GET(
  request: NextRequest,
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

    const { id } = await params;
    const supabase = createAdminSupabaseClient();

    // Query approval history
    const { data: approvals, error: approvalsError } = await supabase
      .from('content_approval')
      .select(`
        *,
        requester:requested_by(name)
      `)
      .eq('content_id', id)
      .order('created_at', { ascending: false });

    if (approvalsError) {
      throw approvalsError;
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: approvals || []
    });
  } catch (error) {
    console.error('Get approvals error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to fetch approval history' },
      { status: 500 }
    );
  }
}
