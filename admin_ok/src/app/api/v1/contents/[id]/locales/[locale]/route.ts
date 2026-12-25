export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { ContentLocale, TranslationStatus } from '@/types/content';

type RouteContext = { params: Promise<{ id: string; locale: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const { id, locale } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('content_locale')
      .select('*, translator:translated_by(name)')
      .eq('content_id', id)
      .eq('locale', locale)
      .single();

    if (error || !data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '번역을 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json<ApiResponse<ContentLocale>>({ success: true, data });
  } catch (err) {
    console.error('Content locale detail error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '번역 수정 권한이 없습니다.' }, { status: 403 });
    }

    const { id, locale } = await context.params;
    const body: { data?: Record<string, unknown>; translation_status?: TranslationStatus } = await request.json();

    if (!body.data && !body.translation_status) {
      return NextResponse.json<ApiResponse>({ success: false, error: '수정할 필드가 없습니다.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    const updateData: Record<string, unknown> = {
      translated_by: user.id,
      updated_at: new Date().toISOString(),
    };
    if (body.data !== undefined) updateData.data = body.data;
    if (body.translation_status !== undefined) updateData.translation_status = body.translation_status;

    const { data: updated, error } = await supabase
      .from('content_locale')
      .update(updateData)
      .eq('content_id', id)
      .eq('locale', locale)
      .select('*, translator:translated_by(name)')
      .single();

    if (error || !updated) {
      console.error('Content locale update error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '번역 수정 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_LOCALE,
      target_type: 'content_locale',
      target_id: updated.id,
      target_label: `${locale} 번역`,
      after: { locale, translation_status: updated.translation_status },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse<ContentLocale>>({ success: true, data: updated });
  } catch (err) {
    console.error('Content locale update error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/contents'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '번역 삭제 권한이 없습니다.' }, { status: 403 });
    }

    const { id, locale } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data: existing } = await supabase
      .from('content_locale')
      .select('id')
      .eq('content_id', id)
      .eq('locale', locale)
      .single();

    if (!existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '번역을 찾을 수 없습니다.' }, { status: 404 });
    }

    const { error } = await supabase
      .from('content_locale')
      .delete()
      .eq('content_id', id)
      .eq('locale', locale);

    if (error) {
      console.error('Content locale delete error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '번역 삭제 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_LOCALE,
      target_type: 'content_locale',
      target_id: existing.id,
      target_label: `${locale} 번역 삭제`,
      before: { locale },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '번역이 삭제되었습니다.' });
  } catch (err) {
    console.error('Content locale delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
