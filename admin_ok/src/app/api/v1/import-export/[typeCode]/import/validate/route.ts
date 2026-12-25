export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { ApiResponse } from '@/types/auth';
import type { ImportValidationDetail } from '@/types/import-export';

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

    if (!file) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일을 선택해주세요.' }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json<ApiResponse>({ success: false, error: '파일 크기가 10MB를 초과합니다.' }, { status: 400 });
    }

    const text = await file.text();
    // Remove BOM
    const cleanText = text.startsWith('\uFEFF') ? text.slice(1) : text;
    const lines = cleanText.split('\n').filter(l => l.trim());

    if (lines.length < 2) {
      return NextResponse.json<ApiResponse>({ success: false, error: '데이터가 없습니다.' }, { status: 400 });
    }

    const headers = parseCsvLine(lines[0]);
    // Skip description row if it looks like one (second row)
    let dataStartIdx = 1;
    if (lines.length > 2) {
      const secondRow = parseCsvLine(lines[1]);
      // Check if it looks like a description (contains parentheses or type keywords)
      if (secondRow.some(v => v.includes('(') || v.includes('[필수]'))) {
        dataStartIdx = 2;
      }
    }

    const dataLines = lines.slice(dataStartIdx);
    if (dataLines.length > 1000) {
      return NextResponse.json<ApiResponse>({ success: false, error: '최대 1,000행까지 가능합니다.' }, { status: 400 });
    }

    const fieldSchema = (contentType.field_schema as Array<{ name: string; type: string; required?: boolean; options?: string[] }>) || [];
    const fieldMap = new Map(fieldSchema.map(f => [f.name, f]));
    // Also map with asterisk for required fields
    fieldSchema.filter(f => f.required).forEach(f => fieldMap.set(`${f.name}*`, f));

    const details: ImportValidationDetail[] = [];
    const preview: Record<string, unknown>[] = [];
    let validCount = 0;

    for (let i = 0; i < dataLines.length; i++) {
      const rowNum = dataStartIdx + i + 1;
      const values = parseCsvLine(dataLines[i]);
      let rowValid = true;
      const rowData: Record<string, unknown> = {};

      headers.forEach((header, idx) => {
        const cleanHeader = header.replace('*', '');
        const value = values[idx] ?? '';

        if (cleanHeader === '_id' || cleanHeader === '_status') {
          rowData[cleanHeader] = value;
          return;
        }

        const field = fieldMap.get(header) || fieldMap.get(cleanHeader);
        if (!field) return;

        rowData[field.name] = value;

        // Required check
        if (field.required && !value) {
          details.push({ row: rowNum, field: field.name, value: null, level: 'ERROR', message: '필수 필드입니다' });
          rowValid = false;
        }

        // Type validation
        if (value) {
          if (field.type === 'number' && isNaN(Number(value))) {
            details.push({ row: rowNum, field: field.name, value, level: 'ERROR', message: '숫자 형식이 아닙니다' });
            rowValid = false;
          }
          if (field.type === 'select' && field.options && !field.options.includes(value)) {
            details.push({ row: rowNum, field: field.name, value, level: 'ERROR', message: `허용된 옵션에 없음. 허용 값: ${field.options.join(', ')}` });
            rowValid = false;
          }
          if (field.type === 'boolean' && !['TRUE', 'FALSE', 'true', 'false', '1', '0', 'Y', 'N', 'y', 'n'].includes(value)) {
            details.push({ row: rowNum, field: field.name, value, level: 'ERROR', message: 'TRUE/FALSE 값이어야 합니다' });
            rowValid = false;
          }
          if (value.length > 10000) {
            details.push({ row: rowNum, field: field.name, value: `(${value.length} chars)`, level: 'WARNING', message: '10,000자 초과' });
          }
        }
      });

      // If mode=upsert and _id provided, check it exists
      if (mode === 'upsert' && rowData._id) {
        const { data: existing } = await supabase
          .from('content')
          .select('id')
          .eq('id', rowData._id as string)
          .eq('content_type_id', contentType.id)
          .single();
        if (!existing) {
          details.push({ row: rowNum, field: '_id', value: rowData._id as string, level: 'ERROR', message: '존재하지 않는 컨텐츠 ID입니다' });
          rowValid = false;
        }
      }

      if (rowValid) validCount++;
      if (preview.length < 5) {
        preview.push({ ...rowData, _valid: rowValid });
      }
    }

    const errors = details.filter(d => d.level === 'ERROR').length;
    const warnings = details.filter(d => d.level === 'WARNING').length;

    // Generate a validation token (simple timestamp-based)
    const validationToken = `tok_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Store validation data temporarily in a simple way (use metadata in response)
    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        total_rows: dataLines.length,
        valid: validCount,
        errors,
        warnings,
        details: details.slice(0, 100),
        preview,
        validation_token: validationToken,
        content_type_id: contentType.id,
      },
    });
  } catch (err) {
    console.error('Import validate error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
