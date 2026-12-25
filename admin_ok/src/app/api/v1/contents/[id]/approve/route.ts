export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { sendNotification } from '@/lib/notification/service';

export async function POST(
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

    if (!(await hasMenuPermission(user, '/approvals'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Only SUPERADMIN can approve content' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const supabase = createAdminSupabaseClient();

    // Get content and verify status
    const { data: content, error: contentError } = await supabase
      .from('contents')
      .select('*')
      .eq('id', id)
      .single();

    if (contentError || !content) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Content not found' },
        { status: 404 }
      );
    }

    if (content.status !== 'review_requested') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Content must be in review_requested status to approve' },
        { status: 400 }
      );
    }

    // Update content status
    const { error: updateError } = await supabase
      .from('contents')
      .update({ status: 'approved' })
      .eq('id', id);

    if (updateError) {
      throw updateError;
    }

    // Insert approval record
    const { error: approvalError } = await supabase
      .from('content_approval')
      .insert({
        content_id: id,
        action: 'APPROVE',
        from_status: 'review_requested',
        to_status: 'approved',
        requested_by: user.id
      });

    if (approvalError) {
      throw approvalError;
    }

    // Log activity
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.APPROVE_CONTENT,
      target_type: 'content',
      target_id: id,
      ip_address: ip
    });

    // Send notification to content creator
    sendNotification({
      event_type: 'CONTENT_APPROVED',
      title: '컨텐츠가 승인되었습니다',
      body: `${user.name}님이 컨텐츠를 승인했습니다.`,
      link: `/contents/${content.content_type_code}/${id}`,
      actor_id: user.id,
      metadata: { content_id: id, created_by: content.created_by, content_title: content.title },
    }).catch(() => {});

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Content approved successfully'
    });
  } catch (error) {
    console.error('Approve content error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to approve content' },
      { status: 500 }
    );
  }
}
