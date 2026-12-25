export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import type { ScheduleType } from '@/types/content';

// POST - Create schedule
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || !(await hasMenuPermission(user, '/schedules'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '권한이 없습니다.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { schedule_type, scheduled_at, end_scheduled_at } = body as {
      schedule_type: ScheduleType;
      scheduled_at: string;
      end_scheduled_at?: string;
    };

    if (!schedule_type || !scheduled_at) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '필수 항목이 누락되었습니다.' },
        { status: 400 }
      );
    }

    // Validate scheduled_at > now
    if (new Date(scheduled_at) <= new Date()) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '예약 시간은 현재 시간보다 이후여야 합니다.' },
        { status: 400 }
      );
    }

    // Validate end_scheduled_at > scheduled_at if provided
    if (end_scheduled_at && new Date(end_scheduled_at) <= new Date(scheduled_at)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '종료 시간은 시작 시간보다 이후여야 합니다.' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Check content exists
    const { data: content, error: contentError } = await supabase
      .from('content')
      .select('id, status')
      .eq('id', id)
      .single();

    if (contentError || !content) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '컨텐츠를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // Validate content status for publish scheduling
    if (schedule_type === 'PUBLISH' || schedule_type === 'BOTH') {
      if (content.status !== 'approved') {
        return NextResponse.json<ApiResponse>(
          { success: false, error: '승인된 컨텐츠만 예약 발행할 수 있습니다.' },
          { status: 400 }
        );
      }
    }

    // Check no existing PENDING schedule
    const { data: existingSchedule } = await supabase
      .from('content_schedule')
      .select('id')
      .eq('content_id', id)
      .eq('status', 'PENDING')
      .single();

    if (existingSchedule) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '이미 대기 중인 예약이 있습니다.' },
        { status: 400 }
      );
    }

    // Create schedule
    const { data: schedule, error: scheduleError } = await supabase
      .from('content_schedule')
      .insert({
        content_id: id,
        schedule_type,
        scheduled_at,
        end_scheduled_at: end_scheduled_at || null,
        status: 'PENDING',
        retry_count: 0,
        created_by: user.id,
      })
      .select()
      .single();

    if (scheduleError || !schedule) {
      console.error('Schedule creation error:', scheduleError);
      return NextResponse.json<ApiResponse>(
        { success: false, error: '예약 생성에 실패했습니다.' },
        { status: 500 }
      );
    }

    // Update content.is_scheduled
    await supabase
      .from('content')
      .update({ is_scheduled: true })
      .eq('id', id);

    // Log activity
    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_SCHEDULE,
      target_type: 'content_schedule',
      target_id: schedule.id,
      target_label: `${content.id} - ${schedule_type}`,
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: schedule });
  } catch (err) {
    console.error('Create schedule error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '예약 생성 오류' },
      { status: 500 }
    );
  }
}

// GET - Get current schedule for content
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || !(await hasMenuPermission(user, '/schedules'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '권한이 없습니다.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const supabase = createAdminSupabaseClient();

    const { data: schedule, error } = await supabase
      .from('content_schedule')
      .select('*, content(id, data, status, content_type_id), creator:created_by(name)')
      .eq('content_id', id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Get schedule error:', error);
      return NextResponse.json<ApiResponse>(
        { success: false, error: '예약 조회 오류' },
        { status: 500 }
      );
    }

    return NextResponse.json<ApiResponse>({ success: true, data: schedule || null });
  } catch (err) {
    console.error('Get schedule error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '예약 조회 오류' },
      { status: 500 }
    );
  }
}

// PUT - Update schedule
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || !(await hasMenuPermission(user, '/schedules'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '권한이 없습니다.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { schedule_type, scheduled_at, end_scheduled_at } = body as {
      schedule_type?: ScheduleType;
      scheduled_at?: string;
      end_scheduled_at?: string;
    };

    const supabase = createAdminSupabaseClient();

    // Get current schedule
    const { data: currentSchedule, error: fetchError } = await supabase
      .from('content_schedule')
      .select('id, status, content_id')
      .eq('content_id', id)
      .eq('status', 'PENDING')
      .single();

    if (fetchError || !currentSchedule) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '대기 중인 예약을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // Validate scheduled_at > now if provided
    if (scheduled_at && new Date(scheduled_at) <= new Date()) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '예약 시간은 현재 시간보다 이후여야 합니다.' },
        { status: 400 }
      );
    }

    // Validate end_scheduled_at > scheduled_at if provided
    if (end_scheduled_at && scheduled_at && new Date(end_scheduled_at) <= new Date(scheduled_at)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '종료 시간은 시작 시간보다 이후여야 합니다.' },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (schedule_type) updateData.schedule_type = schedule_type;
    if (scheduled_at) updateData.scheduled_at = scheduled_at;
    if (end_scheduled_at !== undefined) updateData.end_scheduled_at = end_scheduled_at || null;

    const { data: updatedSchedule, error: updateError } = await supabase
      .from('content_schedule')
      .update(updateData)
      .eq('id', currentSchedule.id)
      .select()
      .single();

    if (updateError || !updatedSchedule) {
      console.error('Update schedule error:', updateError);
      return NextResponse.json<ApiResponse>(
        { success: false, error: '예약 수정에 실패했습니다.' },
        { status: 500 }
      );
    }

    // Log activity
    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_SCHEDULE,
      target_type: 'content_schedule',
      target_id: currentSchedule.id,
      target_label: `${currentSchedule.content_id}`,
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: updatedSchedule });
  } catch (err) {
    console.error('Update schedule error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '예약 수정 오류' },
      { status: 500 }
    );
  }
}

// DELETE - Cancel schedule
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getAuthUser();
    if (!user || !(await hasMenuPermission(user, '/schedules'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '권한이 없습니다.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const supabase = createAdminSupabaseClient();

    // Get current schedule
    const { data: currentSchedule, error: fetchError } = await supabase
      .from('content_schedule')
      .select('id, content_id, status')
      .eq('content_id', id)
      .eq('status', 'PENDING')
      .single();

    if (fetchError || !currentSchedule) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '대기 중인 예약을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // Update schedule status to CANCELLED
    const { error: updateError } = await supabase
      .from('content_schedule')
      .update({ status: 'CANCELLED', updated_at: new Date().toISOString() })
      .eq('id', currentSchedule.id);

    if (updateError) {
      console.error('Cancel schedule error:', updateError);
      return NextResponse.json<ApiResponse>(
        { success: false, error: '예약 취소에 실패했습니다.' },
        { status: 500 }
      );
    }

    // Update content.is_scheduled to false
    await supabase
      .from('content')
      .update({ is_scheduled: false })
      .eq('id', id);

    // Log activity
    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CANCEL_SCHEDULE,
      target_type: 'content_schedule',
      target_id: currentSchedule.id,
      target_label: `${currentSchedule.content_id}`,
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true });
  } catch (err) {
    console.error('Cancel schedule error:', err);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '예약 취소 오류' },
      { status: 500 }
    );
  }
}
