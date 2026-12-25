export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { ContentLocale, TranslationStatus } from '@/types/content';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('content_locale')
      .select('*, translator:translated_by(name)')
      .eq('content_id', id)
      .order('locale', { ascending: true });

    if (error) {
      console.error('Content locale list error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '번역을 불러오지 못했습니다.' }, { status: 500 });
    }

    return NextResponse.json<ApiResponse<ContentLocale[]>>({ success: true, data: data || [] });
  } catch (err) {
    console.error('Content locale list error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '번역 생성 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body: { locale: string; data: Record<string, unknown>; translation_status: TranslationStatus } = await request.json();

    if (!body.locale || !body.data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '필수 필드가 누락되었습니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Check if locale already exists for this content
    const { data: existing } = await supabase
      .from('content_locale')
      .select('id')
      .eq('content_id', id)
      .eq('locale', body.locale)
      .single();

    let result;
    if (existing) {
      // Update existing
      const { data: updated, error } = await supabase
        .from('content_locale')
        .update({
          data: body.data,
          translation_status: body.translation_status || 'DRAFT',
          translated_by: user.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select('*, translator:translated_by(name)')
        .single();

      if (error) {
        console.error('Content locale update error:', error);
        return NextResponse.json<ApiResponse>({ success: false, error: '번역 수정 실패' }, { status: 500 });
      }
      result = updated;
    } else {
      // Create new
      const { data: created, error } = await supabase
        .from('content_locale')
        .insert({
          content_id: id,
          locale: body.locale,
          data: body.data,
          translation_status: body.translation_status || 'DRAFT',
          translated_by: user.id,
        })
        .select('*, translator:translated_by(name)')
        .single();

      if (error) {
        console.error('Content locale create error:', error);
        return NextResponse.json<ApiResponse>({ success: false, error: '번역 생성 실패' }, { status: 500 });
      }
      result = created;
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_LOCALE,
      target_type: 'content_locale',
      target_id: result.id,
      target_label: `${body.locale} 번역`,
      after: { locale: body.locale, translation_status: body.translation_status },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse<ContentLocale>>({ success: true, data: result });
  } catch (err) {
    console.error('Content locale create error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
