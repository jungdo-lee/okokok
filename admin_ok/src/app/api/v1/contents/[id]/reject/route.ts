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
        { success: false, error: 'Only SUPERADMIN can reject content' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const { reason } = body;

    // Validate reason
    if (!reason || typeof reason !== 'string' || reason.trim().length < 10) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Rejection reason is required and must be at least 10 characters' },
        { status: 400 }
      );
    }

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
        { success: false, error: 'Content must be in review_requested status to reject' },
        { status: 400 }
      );
    }

    // Update content status
    const { error: updateError } = await supabase
      .from('contents')
      .update({ status: 'draft' })
      .eq('id', id);

    if (updateError) {
      throw updateError;
    }

    // Insert approval record
    const { error: approvalError } = await supabase
      .from('content_approval')
      .insert({
        content_id: id,
        action: 'REJECT',
        from_status: 'review_requested',
        to_status: 'draft',
        requested_by: user.id,
        reason: reason.trim()
      });

    if (approvalError) {
      throw approvalError;
    }

    // Log activity
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.REJECT_CONTENT,
      target_type: 'content',
      target_id: id,
      ip_address: ip
    });

    // Send notification to content creator
    sendNotification({
      event_type: 'CONTENT_REJECTED',
      title: '컨텐츠가 반려되었습니다',
      body: `${user.name}님이 컨텐츠를 반려했습니다. 사유: ${reason.trim()}`,
      link: `/contents/${content.content_type_code}/${id}`,
      actor_id: user.id,
      metadata: { content_id: id, created_by: content.created_by, content_title: content.title, reason: reason.trim() },
    }).catch(() => {});

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Content rejected successfully'
    });
  } catch (error) {
    console.error('Reject content error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to reject content' },
      { status: 500 }
    );
  }
}
