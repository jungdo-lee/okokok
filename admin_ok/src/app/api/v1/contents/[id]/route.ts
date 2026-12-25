export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';
import { ContentUpdateInput } from '@/types/content';
import { createVersionSnapshot } from '@/lib/versioning';
import { extractMediaIds, updateMediaRefCounts } from '@/lib/media-refs';
import { sendNotification } from '@/lib/notification/service';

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
      .from('content')
      .select('*, creator:created_by(name)')
      .eq('id', id)
      .single();

    if (error || !data) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠를 찾을 수 없습니다.' }, { status: 404 });
    }

    return NextResponse.json<ApiResponse>({ success: true, data });
  } catch (err) {
    console.error('Content detail error:', err);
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
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 수정 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body: ContentUpdateInput = await request.json();
    const supabase = createAdminSupabaseClient();

    // Get current state for before snapshot
    const { data: currentContent } = await supabase
      .from('content')
      .select('status, data, content_type_id')
      .eq('id', id)
      .single();

    // Get content type name for target_label
    let contentTypeName = '';
    if (currentContent?.content_type_id) {
      const { data: ctData } = await supabase.from('content_type').select('name').eq('id', currentContent.content_type_id).single();
      contentTypeName = ctData?.name || '';
    }

    const updateData: Record<string, unknown> = { updated_by: user.id };
    if (body.status !== undefined) updateData.status = body.status;
    if (body.data !== undefined) updateData.data = body.data;

    const { data: updated, error } = await supabase
      .from('content')
      .update(updateData)
      .eq('id', id)
      .select('*, creator:created_by(name)')
      .single();

    if (error) {
      console.error('Content update error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 수정 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.UPDATE_CONTENT,
      target_type: 'content',
      target_id: id,
      target_label: contentTypeName,
      before: currentContent ? { status: currentContent.status, data: currentContent.data } : undefined,
      after: { status: updated.status, data: updated.data },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    // Create version snapshot with changed fields
    if (currentContent) {
      const changedFields = body.data
        ? Object.keys(body.data).filter(k =>
            JSON.stringify((currentContent.data as Record<string, unknown>)?.[k]) !== JSON.stringify(body.data?.[k])
          )
        : [];

      createVersionSnapshot({
        contentId: id,
        data: updated.data,
        status: updated.status,
        changedFields,
        createdBy: user.id,
      }).catch(console.error);

      // Update media reference counts (fire-and-forget)
      const beforeIds = extractMediaIds(currentContent.data as Record<string, unknown>);
      const afterIds = extractMediaIds(updated.data as Record<string, unknown>);
      if (beforeIds.length > 0 || afterIds.length > 0) {
        updateMediaRefCounts(beforeIds, afterIds).catch(console.error);
      }

      // Auto-mark translations as NEEDS_UPDATE if i18n fields were changed
      if (changedFields.length > 0) {
        // Get content type field_schema to check for i18n fields
        const { data: contentTypeData } = await supabase
          .from('content_type')
          .select('field_schema')
          .eq('id', currentContent.content_type_id)
          .single();

        if (contentTypeData?.field_schema) {
          const fieldSchema = contentTypeData.field_schema as Array<{ name: string; i18n?: boolean }>;
          const i18nFieldNames = fieldSchema.filter(f => f.i18n).map(f => f.name);
          const hasI18nChanges = changedFields.some(field => i18nFieldNames.includes(field));

          if (hasI18nChanges) {
            // Fire-and-forget: mark translations as NEEDS_UPDATE
            (async () => {
              try {
                await supabase
                  .from('content_locale')
                  .update({ translation_status: 'NEEDS_UPDATE', updated_at: new Date().toISOString() })
                  .eq('content_id', id)
                  .neq('translation_status', 'NEEDS_UPDATE');
              } catch (err) {
                console.error('Failed to update translation status:', err);
              }
            })();
          }
        }
      }
    }

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('Content update error:', err);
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
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 삭제 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    const { data: content } = await supabase
      .from('content')
      .select('id, content_type_id, status, data, created_by')
      .eq('id', id)
      .single();

    if (!content) {
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Get content type name for target_label
    let ctName = '';
    if (content.content_type_id) {
      const { data: ctData } = await supabase.from('content_type').select('name').eq('id', content.content_type_id).single();
      ctName = ctData?.name || '';
    }

    // Soft delete: update status to 'deleted'
    const { error } = await supabase
      .from('content')
      .update({
        status: 'deleted',
        previous_status: content.status,
        deleted_at: new Date().toISOString(),
        deleted_by: user.id,
      })
      .eq('id', id);

    if (error) {
      console.error('Content soft delete error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '컨텐츠 삭제 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.SOFT_DELETE_CONTENT,
      target_type: 'content',
      target_id: id,
      target_label: ctName,
      before: { content_type_id: content.content_type_id, status: content.status, data: content.data },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    // Cancel any pending schedules for this content
    await supabase
      .from('content_schedule')
      .delete()
      .eq('content_id', id)
      .in('status', ['pending', 'scheduled']);

    // Send notification if deleter is different from creator
    if (content.created_by && content.created_by !== user.id) {
      sendNotification({
        event_type: 'CONTENT_DELETED',
        title: `"${(content.data as Record<string, unknown>)?.title || '컨텐츠'}" 삭제됨`,
        body: `${user.name}님이 컨텐츠를 휴지통으로 이동했습니다.`,
        link: '/trash',
        metadata: { content_id: id, owner_id: content.created_by },
        actor_id: user.id,
      }).catch(console.error);
    }

    return NextResponse.json<ApiResponse>({ success: true, message: '컨텐츠가 휴지통으로 이동되었습니다.' });
  } catch (err) {
    console.error('Content soft delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
