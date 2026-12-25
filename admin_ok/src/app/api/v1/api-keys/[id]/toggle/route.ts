export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

export async function POST(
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

    // Get current state
    const { data: apiKey } = await supabase
      .from('api_key')
      .select('id, name, is_active')
      .eq('id', id)
      .single();

    if (!apiKey) {
      return NextResponse.json<ApiResponse>({ success: false, error: 'API Key를 찾을 수 없습니다.' }, { status: 404 });
    }

    const { data: updated, error } = await supabase
      .from('api_key')
      .update({ is_active: !apiKey.is_active })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.TOGGLE_API_KEY,
      target_type: 'api_key',
      target_id: id,
      target_label: apiKey.name,
      details: { is_active: !apiKey.is_active },
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('API key toggle error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
