export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { logActivity } from '@/lib/audit';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function POST(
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
    const body = await request.json();
    const { reason } = body;

    if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Reason is required and must be at least 5 characters' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Get admin
    const { data: admin, error: fetchError } = await supabase
      .from('admin')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !admin) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Admin not found' },
        { status: 404 }
      );
    }

    if (admin.status !== 'pending_approval') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Admin is not pending approval' },
        { status: 400 }
      );
    }

    // Update admin status
    const { error: updateError } = await supabase
      .from('admin')
      .update({
        status: 'rejected',
        rejection_reason: reason.trim(),
      })
      .eq('id', id);

    if (updateError) {
      console.error('Error updating admin:', updateError);
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to reject admin' },
        { status: 500 }
      );
    }

    // Insert registration log
    const { error: logError } = await supabase
      .from('admin_registration_log')
      .insert({
        admin_id: id,
        action: 'REJECT',
        from_status: 'pending_approval',
        to_status: 'rejected',
        processed_by: user.id,
        reason: reason.trim(),
      });

    if (logError) {
      console.error('Error creating registration log:', logError);
    }

    // Log activity
    await logActivity({
      action: ActivityAction.REJECT_ADMIN,
      admin_id: user.id,
      admin_name: user.name,
      target_type: 'admin',
      target_id: id,
      target_label: admin.name,
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Admin rejected successfully',
    });
  } catch (error) {
    console.error('Unexpected error in POST /api/v1/registrations/[id]/reject:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
