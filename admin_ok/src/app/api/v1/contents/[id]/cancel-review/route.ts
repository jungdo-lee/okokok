export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { logActivity } from '@/lib/audit';
import { ActivityAction, RoleName } from '@/types';
import { ApiResponse } from '@/types/auth';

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
        { success: false, error: 'Content must be in review_requested status to cancel review' },
        { status: 400 }
      );
    }

    // Check if user is the original requester or SUPERADMIN
    const isSuperAdmin = user.role === RoleName.SUPERADMIN;
    const isOriginalRequester = content.created_by === user.id;

    if (!isSuperAdmin && !isOriginalRequester) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Only the original requester or SUPERADMIN can cancel review' },
        { status: 403 }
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
        action: 'CANCEL',
        from_status: 'review_requested',
        to_status: 'draft',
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
      action: ActivityAction.CANCEL_REVIEW,
      target_type: 'content',
      target_id: id,
      ip_address: ip
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Review cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel review error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to cancel review' },
      { status: 500 }
    );
  }
}
