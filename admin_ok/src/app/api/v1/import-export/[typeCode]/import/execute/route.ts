export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { createVersionSnapshot } from '@/lib/versioning';

type RouteContext = { params: Promise<{ typeCode: string }> };

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = false;
      } else { current += ch; }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') { result.push(current.trim()); current = ''; }
      else { current += ch; }
    }
  }
  result.push(current.trim());
  return result;
}

function parseFieldValue(value: string, type: string): unknown {
  if (!value) return null;
  switch (type) {
    case 'number': return Number(value);
    case 'boolean': return ['TRUE', 'true', '1', 'Y', 'y'].includes(value);
    case 'multiselect': return value.split('|').map(v => v.trim());
    default: return value;
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }
    if (!(await hasMenuPermission(user, '/contents'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '권한이 없습니다.' }, { status: 403 });
    }

    const { typeCode } = await context.params;
    const startTime = Date.now();
    const supabase = createAdminSupabaseClient();

    const { data: contentType } = await supabase
      .from('content_type')
      .select('id, name, code, field_schema')
      .eq('code', typeCode)
      .single();

    if (!contentType) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 유형을 찾을 수 없습니다.' }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const mode = (formData.get('mode') as string) || 'insert';
    const skipErrors = formData.get('skip_errors') === 'true';

    if (!file) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 선택해주세요.' }, { status: 400 });
    }

    const text = await file.text();
    const cleanText = text.startsWith('\uFEFF') ? text.slice(1) : text;
    const lines = cleanText.split('\n').filter(l => l.trim());
    const headers = parseCsvLine(lines[0]);

    let dataStartIdx = 1;
    if (lines.length > 2) {
      const secondRow = parseCsvLine(lines[1]);
      if (secondRow.some(v => v.includes('(') || v.includes('[필수]'))) dataStartIdx = 2;
    }
    const dataLines = lines.slice(dataStartIdx);

    const fieldSchema = (contentType.field_schema as Array<{ name: string; type: string; required?: boolean; options?: string[] }>) || [];
    const fieldMap = new Map(fieldSchema.map(f => [f.name, f]));
    fieldSchema.filter(f => f.required).forEach(f => fieldMap.set(`${f.name}*`, f));

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const errors: { row: number; reason: string }[] = [];

    for (let i = 0; i < dataLines.length; i++) {
      const rowNum = dataStartIdx + i + 1;
      const values = parseCsvLine(dataLines[i]);
      const rowData: Record<string, unknown> = {};
      let contentId = '';
      let contentStatus = 'draft';
      let hasError = false;

      headers.forEach((header, idx) => {
        const cleanHeader = header.replace('*', '');
        const value = values[idx] ?? '';

        if (cleanHeader === '_id') { contentId = value; return; }
        if (cleanHeader === '_status') { if (value) contentStatus = value.toLowerCase(); return; }

        const field = fieldMap.get(header) || fieldMap.get(cleanHeader);
        if (!field) return;

        if (field.required && !value) { hasError = true; return; }
        if (value) {
          rowData[field.name] = parseFieldValue(value, field.type);
        }
      });

      if (hasError) {
        if (skipErrors) { skipped++; continue; }
        errors.push({ row: rowNum, reason: '필수 필드 누락' });
        skipped++;
        continue;
      }

      try {
        if (mode === 'upsert' && contentId) {
          // Update existing
          const { error } = await supabase
            .from('content')
            .update({ data: rowData, status: contentStatus, updated_by: user.id })
            .eq('id', contentId)
            .eq('content_type_id', contentType.id);

          if (error) {
            errors.push({ row: rowNum, reason: error.message });
            skipped++;
          } else {
            updated++;
            createVersionSnapshot({ contentId, data: rowData, status: contentStatus, changeSummary: '일괄 업데이트', createdBy: user.id }).catch(console.error);
          }
        } else {
          // Insert new
          const { data: created, error } = await supabase
            .from('content')
            .insert({
              content_type_id: contentType.id,
              status: contentStatus,
              data: rowData,
              created_by: user.id,
              updated_by: user.id,
            })
            .select('id')
            .single();

          if (error) {
            errors.push({ row: rowNum, reason: error.message });
            skipped++;
          } else {
            inserted++;
            if (created) {
              createVersionSnapshot({ contentId: created.id, data: rowData, status: contentStatus, changeSummary: '일괄 가져오기', createdBy: user.id }).catch(console.error);
            }
          }
        }
      } catch (err) {
        errors.push({ row: rowNum, reason: err instanceof Error ? err.message : String(err) });
        skipped++;
      }
    }

    const durationMs = Date.now() - startTime;
    const ip = request.headers.get('x-forwarded-for') || 'unknown';

    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.BULK_IMPORT,
      target_type: 'content',
      target_label: contentType.name,
      details: {
        file_name: file.name,
        total_rows: dataLines.length,
        inserted,
        updated,
        skipped,
        errors: errors.length,
        duration_ms: durationMs,
      },
      ip_address: ip,
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { inserted, updated, skipped, errors: errors.slice(0, 50), duration_ms: durationMs },
    });
  } catch (err) {
    console.error('Import execute error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
