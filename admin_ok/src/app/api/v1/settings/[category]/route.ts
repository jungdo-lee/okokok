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
  }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { category } = await params;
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
    const { data, error } = await supabase
      .from('system_config')
      .select('*')
      .eq('category', category)
      .order('sort_order', { ascending: true });

    if (error) throw error;

    // Mask sensitive values
    const maskedData = data?.map((config: SystemConfig) => ({
      ...config,
      config_value: config.is_sensitive ? '••••••••' : config.config_value,
    }));

    return NextResponse.json<ApiResponse>({
      success: true,
      data: maskedData || [],
    });
  } catch (error) {
    console.error('Failed to fetch category settings:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '설정 조회에 실패했습니다.' },
      { status: 500 }
    );
  }
}

function validateConfigValue(
  value: unknown,
  valueType: string,
  validation: Record<string, unknown> | null
): boolean {
  // Type validation
  switch (valueType) {
    case 'STRING':
      if (typeof value !== 'string') return false;
      break;
    case 'NUMBER':
      if (typeof value !== 'number') return false;
      if (validation) {
        if (validation.min !== undefined && value < (validation.min as number)) return false;
        if (validation.max !== undefined && value > (validation.max as number)) return false;
      }
      break;
    case 'BOOLEAN':
      if (typeof value !== 'boolean') return false;
      break;
    case 'ARRAY':
      if (!Array.isArray(value)) return false;
      break;
    case 'JSON':
      if (typeof value !== 'object' || value === null) return false;
      break;
  }
  return true;
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const { category } = await params;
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

    const body = await request.json();
    const { configs } = body as {
      configs: { config_key: string; config_value: unknown }[];
    };

    if (!configs || !Array.isArray(configs)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '올바르지 않은 요청입니다.' },
        { status: 400 }
      );
    }

    const supabase = createAdminSupabaseClient();

    // Fetch existing configs to validate
    const { data: existingConfigs } = await supabase
      .from('system_config')
      .select('*')
      .eq('category', category);

    if (!existingConfigs) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: '설정을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const configMap = new Map(
      existingConfigs.map((c: SystemConfig) => [c.config_key, c])
    );

    // Validate and update each config
    for (const configUpdate of configs) {
      const existing = configMap.get(configUpdate.config_key);
      if (!existing) continue;

      // Validate value
      if (
        !validateConfigValue(
          configUpdate.config_value,
          existing.value_type,
          existing.validation
        )
      ) {
        return NextResponse.json<ApiResponse>(
          {
            success: false,
            error: `${existing.label}의 값이 유효하지 않습니다.`,
          },
          { status: 400 }
        );
      }

      // Update config
      const { error } = await supabase
        .from('system_config')
        .update({
          config_value: configUpdate.config_value,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        })
        .eq('config_key', configUpdate.config_key);

      if (error) throw error;

      // Log activity
      await logActivity({
        admin_id: user.id,
        admin_name: user.name,
        action: ActivityAction.UPDATE_SETTING,
        target_type: 'system_config',
        target_id: existing.id,
        target_label: existing.label,
        before: { config_value: existing.config_value },
        after: { config_value: configUpdate.config_value },
      });
    }

    // Invalidate cache
    invalidateCache();

    // Fetch updated configs
    const { data: updatedConfigs } = await supabase
      .from('system_config')
      .select('*')
      .eq('category', category)
      .order('sort_order', { ascending: true });

    // Mask sensitive values
    const maskedData = updatedConfigs?.map((config: SystemConfig) => ({
      ...config,
      config_value: config.is_sensitive ? '••••••••' : config.config_value,
    }));

    return NextResponse.json<ApiResponse>({
      success: true,
      data: maskedData || [],
    });
  } catch (error) {
    console.error('Failed to update settings:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '설정 업데이트에 실패했습니다.' },
      { status: 500 }
    );
  }
}
