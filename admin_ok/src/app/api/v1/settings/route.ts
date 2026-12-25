import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { ApiResponse } from '@/types/auth';
import { SystemConfig } from '@/types/settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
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
      .order('category', { ascending: true })
      .order('sort_order', { ascending: true });

    if (error) throw error;

    // Group by category and mask sensitive values
    const grouped: Record<string, SystemConfig[]> = {};

    if (data) {
      data.forEach((config: SystemConfig) => {
        const category = config.category;
        if (!grouped[category]) {
          grouped[category] = [];
        }

        // Mask sensitive values
        if (config.is_sensitive) {
          grouped[category].push({
            ...config,
            config_value: '••••••••',
          });
        } else {
          grouped[category].push(config);
        }
      });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: grouped,
    });
  } catch (error) {
    console.error('Failed to fetch settings:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: '설정 조회에 실패했습니다.' },
      { status: 500 }
    );
  }
}
