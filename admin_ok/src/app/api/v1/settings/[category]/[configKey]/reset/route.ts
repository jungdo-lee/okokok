import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { logActivity } from '@/lib/audit';
import { invalidateCache } from '@/lib/config';
import { ApiResponse } from '@/types/auth';
import { SystemConfig, ConfigCategory } from '@/types/settings';
import { ActivityAction } from '@/types';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{
    category: ConfigCategory;
    configKey: string;
  }>;
}

export async function POST(_request: Request, { params }: RouteParams) {
  try {
    const { configKey } = await params;
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    if (!(await hasMenuPermission(user, '/settings'))) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '권한이 없습니다.' },
        { status: 403 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Fetch existing config
    const { data: existing, error: fetchError } = await supabase
      .from('system_config')
      .select('*')
      .eq('config_key', configKey)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '설정을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const config = existing as SystemConfig;

    // Reset to default value
    const { error: updateError } = await supabase
      .from('system_config')
      .update({
        config_value: config.default_value,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      .eq('config_key', configKey);

    if (updateError) throw updateError;

    // Log activity
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_SETTING,
      target_type: 'system_config',
      target_id: config.id,
      target_label: config.label,
      before: { config_value: config.config_value },
      after: { config_value: config.default_value },
      details: { reset_to_default: true },
    });

    // Invalidate cache
    invalidateCache();

    // Fetch updated config
    const { data: updated } = await supabase
      .from('system_config')
      .select('*')
      .eq('config_key', configKey)
      .single();

    const updatedConfig = updated as SystemConfig;

    // Mask sensitive value
    const maskedConfig = {
      ...updatedConfig,
      config_value: updatedConfig.is_sensitive
        ? '••••••••'
        : updatedConfig.config_value,
    };

    return NextResponse.json<ApiResponse>({
      success: true,
      data: maskedConfig,
    });
  } catch (error) {
    console.error('Failed to reset setting:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '설정 초기화에 실패했습니다.' },
      { status: 500 }
    );
  }
}
