export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { hasMenuPermission } from '@/lib/menu-permission';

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

    if (!(await hasMenuPermission(user, '/contents'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Insufficient permissions' },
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

    if (content.status !== 'approved') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Content must be approved before publishing' },
        { status: 400 }
      );
    }

    // Update content status and updated_at
    const { error: updateError } = await supabase
      .from('contents')
      .update({
        status: 'published',
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (updateError) {
      throw updateError;
    }

    // Insert approval record
    const { error: approvalError } = await supabase
      .from('content_approval')
      .insert({
        content_id: id,
        action: 'PUBLISH',
        from_status: 'approved',
        to_status: 'published',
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
      action: ActivityAction.PUBLISH_CONTENT,
      target_type: 'content',
      target_id: id,
      ip_address: ip
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Content published successfully'
    });
  } catch (error) {
    console.error('Publish content error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to publish content' },
      { status: 500 }
    );
  }
}
