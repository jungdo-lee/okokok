export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { logActivity } from '@/lib/audit';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { sendNotification } from '@/lib/notification/service';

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
    const { role_id } = body;

    if (!role_id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'role_id is required' },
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
        status: 'active',
        role_id,
        approved_by: user.id,
        approved_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) {
      console.error('Error updating admin:', updateError);
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to approve admin' },
        { status: 500 }
      );
    }

    // Insert registration log
    const { error: logError } = await supabase
      .from('admin_registration_log')
      .insert({
        admin_id: id,
        action: 'APPROVE',
        from_status: 'pending_approval',
        to_status: 'active',
        processed_by: user.id,
      });

    if (logError) {
      console.error('Error creating registration log:', logError);
    }

    // Log activity
    await logActivity({
      action: ActivityAction.APPROVE_ADMIN,
      admin_id: user.id,
      admin_name: user.name,
      target_type: 'admin',
      target_id: id,
      target_label: admin.name,
    });

    // Notify the approved admin
    sendNotification({
      event_type: 'CONTENT_PUBLISHED', // reuse as "account activated"
      title: '가입 승인 완료',
      body: `관리자 가입이 승인되었습니다. 이제 시스템을 이용할 수 있습니다.`,
      link: '/dashboard',
      actor_id: user.id,
      metadata: { admin_id: id, admin_name: admin.name },
    }).catch(() => {});

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Admin approved successfully',
    });
  } catch (error) {
    console.error('Unexpected error in POST /api/v1/registrations/[id]/approve:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
