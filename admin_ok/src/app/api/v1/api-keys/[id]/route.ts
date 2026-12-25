export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/api-keys'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await params;
    const supabase = createAdminSupabaseClient();

    const { data: apiKey, error } = await supabase
      .from('api_key')
      .select('*, creator:admin!api_key_created_by_fkey(name)')
      .eq('id', id)
      .single();

    if (error || !apiKey) {
      return NextResponse.json<ApiResponse>({ success: false, error: 'API Key를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Get recent usage logs
    const { data: recentLogs } = await supabase
      .from('api_key_usage_log')
      .select('*')
      .eq('api_key_id', id)
      .order('created_at', { ascending: false })
      .limit(10);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { ...apiKey, recent_logs: recentLogs || [] },
    });
  } catch (err) {
    console.error('API key detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/api-keys'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description, scopes, allowed_origins, rate_limit_per_minute, rate_limit_per_day, expires_at } = body;

    const supabase = createAdminSupabaseClient();

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;
    if (scopes !== undefined) updateData.scopes = scopes;
    if (allowed_origins !== undefined) updateData.allowed_origins = allowed_origins;
    if (rate_limit_per_minute !== undefined) updateData.rate_limit_per_minute = rate_limit_per_minute;
    if (rate_limit_per_day !== undefined) updateData.rate_limit_per_day = rate_limit_per_day;
    if (expires_at !== undefined) updateData.expires_at = expires_at;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: '수정할 내용이 없습니다.' }, { status: 400 });
    }

    // Check name uniqueness if changing
    if (updateData.name) {
      const { data: existing } = await supabase
        .from('api_key')
        .select('id')
        .eq('name', updateData.name)
        .neq('id', id)
        .single();

      if (existing) {
        return NextResponse.json<ApiResponse>({ success: false, error: '이미 존재하는 이름입니다.' }, { status: 400 });
      }
    }

    const { data: updated, error } = await supabase
      .from('api_key')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error || !updated) {
      return NextResponse.json<ApiResponse>({ success: false, error: 'API Key를 찾을 수 없습니다.' }, { status: 404 });
    }

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_API_KEY,
      target_type: 'api_key',
      target_id: id,
      target_label: updated.name,
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('API key update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/api-keys'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await params;
    const supabase = createAdminSupabaseClient();

    // Get name for logging before delete
    const { data: apiKey } = await supabase
      .from('api_key')
      .select('name')
      .eq('id', id)
      .single();

    if (!apiKey) {
      return NextResponse.json<ApiResponse>({ success: false, error: 'API Key를 찾을 수 없습니다.' }, { status: 404 });
    }

    const { error } = await supabase
      .from('api_key')
      .delete()
      .eq('id', id);

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.DELETE_API_KEY,
      target_type: 'api_key',
      target_id: id,
      target_label: apiKey.name,
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: null });
  } catch (err) {
    console.error('API key delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
