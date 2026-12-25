export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ typeCode: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { typeCode } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data: contentType } = await supabase
      .from('content_type')
      .select('id, name, code, field_schema')
      .eq('code', typeCode)
      .single();

    if (!contentType) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형을 찾을 수 없습니다.' }, { status: 404 });
    }

    const fields = (contentType.field_schema as Array<{ name: string; type: string; required?: boolean; label?: string }>) || [];

    // Build CSV header: _id, _status, title (always), then field_schema fields
    const headers = ['_id', '_status'];
    const descriptions = ['기존 컨텐츠 ID (업데이트 시 필요, 신규 등록 시 비워두세요)', 'DRAFT 또는 PUBLISHED (기본: DRAFT)'];

    for (const field of fields) {
      headers.push(field.required ? `${field.name}*` : field.name);
      descriptions.push(`${field.label || field.name} (${field.type})${field.required ? ' [필수]' : ''}`);
    }

    // BOM for Korean Excel compatibility
    const BOM = '\uFEFF';
    const csvContent = BOM + headers.join(',') + '\n' + descriptions.join(',') + '\n';

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${contentType.code}_template.csv"`,
      },
    });
  } catch (err) {
    console.error('Template download error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
