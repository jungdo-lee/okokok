export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { generateApiKey } from '@/lib/api-key';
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
    const body = await request.json();
    const gracePeriodHours = body.grace_period_hours ?? 0; // 0, 24, or 168 (7 days)

    const supabase = createAdminSupabaseClient();

    // Get current key
    const { data: apiKey } = await supabase
      .from('api_key')
      .select('id, name, key_hash, key_type')
      .eq('id', id)
      .single();

    if (!apiKey) {
      return NextResponse.json<ApiResponse>({ success: false, error: 'API Key를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Generate new key
    const { fullKey, prefix, hash } = generateApiKey(apiKey.key_type);

    const updateData: Record<string, unknown> = {
      key_prefix: prefix,
      key_hash: hash,
      previous_key_hash: apiKey.key_hash,
      rotation_grace_until: gracePeriodHours > 0
        ? new Date(Date.now() + gracePeriodHours * 60 * 60 * 1000).toISOString()
        : null,
    };

    const { data: updated, error } = await supabase
      .from('api_key')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.ROTATE_API_KEY,
      target_type: 'api_key',
      target_id: id,
      target_label: apiKey.name,
      details: { grace_period_hours: gracePeriodHours },
    }).catch(console.error);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { ...updated, full_key: fullKey },
    });
  } catch (err) {
    console.error('API key rotate error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
