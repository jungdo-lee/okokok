export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ id: string }> };

interface DiffField {
  field: string;
  before: unknown;
  after: unknown;
  changed: boolean;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const v1 = searchParams.get('v1');
    const v2 = searchParams.get('v2');

    if (!v1 || !v2) {
      return NextResponse.json<ApiResponse>({ success: false, error: '비교할 버전을 지정해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Fetch both versions
    const { data: version1, error: err1 } = await supabase
      .from('content_version')
      .select('*')
      .eq('id', v1)
      .eq('content_id', id)
      .single();

    const { data: version2, error: err2 } = await supabase
      .from('content_version')
      .select('*')
      .eq('id', v2)
      .eq('content_id', id)
      .single();

    if (err1 || err2 || !version1 || !version2) {
      return NextResponse.json<ApiResponse>({ success: false, error: '버전을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Compare data field by field
    const data1 = version1.data as Record<string, unknown>;
    const data2 = version2.data as Record<string, unknown>;
    const allKeys = Array.from(new Set([...Object.keys(data1), ...Object.keys(data2)]));

    const diff: DiffField[] = allKeys.map((field) => {
      const before = data1[field];
      const after = data2[field];
      const changed = JSON.stringify(before) !== JSON.stringify(after);

      return {
        field,
        before,
        after,
        changed,
      };
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        version1,
        version2,
        diff,
      },
    });
  } catch (err) {
    console.error('Version diff error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
