export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ typeCode: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { typeCode } = await context.params;
    const body = await request.json();
    const { scope, selected_ids, fields: selectedFields, status: statusFilter } = body;

    const supabase = createAdminSupabaseClient();

    // Get content type
    const { data: contentType } = await supabase
      .from('content_type')
      .select('id, name, code, field_schema')
      .eq('code', typeCode)
      .single();

    if (!contentType) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형을 찾을 수 없습니다.' }, { status: 404 });
    }

    // Build query
    let query = supabase
      .from('content')
      .select('id, status, data, created_at, updated_at, creator:created_by(name)')
      .eq('content_type_id', contentType.id)
      .neq('status', 'deleted')
      .order('created_at', { ascending: false })
      .limit(10000);

    if (scope === 'selected' && selected_ids?.length) {
      query = query.in('id', selected_ids);
    }
    if (statusFilter) {
      query = query.eq('status', statusFilter);
    }

    const { data: contents } = await query;
    if (!contents?.length) {
      return NextResponse.json<ApiResponse>({ success: false, error: '내보낼 컨텐츠가 없습니다.' }, { status: 404 });
    }

    const allFields = (contentType.field_schema as Array<{ name: string; type: string; label?: string }>) || [];
    const exportFields = selectedFields?.length
      ? allFields.filter(f => selectedFields.includes(f.name))
      : allFields;

    // Build CSV
    const headers = ['_id', '_status', ...exportFields.map(f => f.name), 'created_at', 'updated_at'];
    const rows = contents.map(c => {
      const data = c.data as Record<string, unknown>;
      const row: string[] = [
        c.id,
        c.status,
        ...exportFields.map(f => {
          const val = data?.[f.name];
          if (val === null || val === undefined) return '';
          if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
          if (Array.isArray(val)) return val.join('|');
          return String(val).replace(/"/g, '""');
        }),
        c.created_at,
        c.updated_at || '',
      ];
      return row.map(v => `"${v}"`).join(',');
    });

    const BOM = '\uFEFF';
    const csvContent = BOM + headers.join(',') + '\n' + rows.join('\n');

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.BULK_EXPORT,
      target_type: 'content',
      target_label: contentType.name,
      details: { count: contents.length, format: 'csv' },
      ip_address: ip,
    }).catch(console.error);

    const timestamp = new Date().toISOString().replace(/[:-]/g, '').slice(0, 15);
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${contentType.code}_export_${timestamp}.csv"`,
      },
    });
  } catch (err) {
    console.error('Export error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
