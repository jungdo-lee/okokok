export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { hasMenuPermission } from '@/lib/menu-permission';
import { logActivity } from '@/lib/audit';
import { ActivityAction } from '@/types';
import { ApiResponse } from '@/types/auth';

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더 이름을 입력해주세요.' }, { status: 400 });
    }

    const supabase = createAdminSupabaseClient();

    // Get current folder
    const { data: folder, error: folderError } = await supabase
      .from('media_folder')
      .select('*')
      .eq('id', id)
      .single();

    if (folderError || !folder) {
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더를 찾을 수 없습니다.' }, { status: 404 });
    }

    const oldPath = folder.path;
    const parentPath = oldPath.substring(0, oldPath.lastIndexOf('/'));
    const newPath = parentPath ? `${parentPath}/${name.trim()}` : `/${name.trim()}`;

    // Check if new path already exists (and it's not the same folder)
    const { data: existing } = await supabase
      .from('media_folder')
      .select('id')
      .eq('path', newPath)
      .neq('id', id)
      .single();

    if (existing) {
      return NextResponse.json<ApiResponse>({ success: false, error: '동일한 경로의 폴더가 이미 존재합니다.' }, { status: 409 });
    }

    // Update this folder
    const { data: updated, error: updateError } = await supabase
      .from('media_folder')
      .update({ name: name.trim(), path: newPath })
      .eq('id', id)
      .select('*')
      .single();

    if (updateError) {
      console.error('Folder rename error:', updateError);
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더 이름 변경 실패' }, { status: 500 });
    }

    // Update all child folder paths
    const { data: childFolders } = await supabase
      .from('media_folder')
      .select('id, path')
      .like('path', `${oldPath}/%`);

    if (childFolders && childFolders.length > 0) {
      for (const child of childFolders) {
        const childNewPath = child.path.replace(oldPath, newPath);
        await supabase
          .from('media_folder')
          .update({ path: childNewPath })
          .eq('id', child.id);
      }
    }

    // Update all file storage_paths under old path
    const { data: files } = await supabase
      .from('media_file')
      .select('id, storage_path')
      .like('storage_path', `${oldPath}/%`);

    if (files && files.length > 0) {
      for (const file of files) {
        const fileNewPath = file.storage_path.replace(oldPath, newPath);
        await supabase
          .from('media_file')
          .update({ storage_path: fileNewPath })
          .eq('id', file.id);
      }
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.CREATE_FOLDER,
      target_type: 'media_folder',
      target_id: id,
      target_label: name.trim(),
      before: { name: folder.name, path: oldPath },
      after: { name: name.trim(), path: newPath },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, data: updated });
  } catch (err) {
    console.error('Folder rename error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    if (!(await hasMenuPermission(user, '/media'))) {
      return NextResponse.json<ApiResponse>({ success: false, error: '미디어 관리 권한이 없습니다.' }, { status: 403 });
    }

    const { id } = await context.params;
    const supabase = createAdminSupabaseClient();

    // Get folder info
    const { data: folder } = await supabase
      .from('media_folder')
      .select('*')
      .eq('id', id)
      .single();

    if (!folder) {
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더를 찾을 수 없습니다.' }, { status: 404 });
    }

    // Check for subfolders
    const { count: subfolderCount } = await supabase
      .from('media_folder')
      .select('id', { count: 'exact', head: true })
      .eq('parent_id', id);

    if (subfolderCount && subfolderCount > 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: '하위 폴더가 있어 삭제할 수 없습니다.' }, { status: 400 });
    }

    // Check for files
    const { count: fileCount } = await supabase
      .from('media_file')
      .select('id', { count: 'exact', head: true })
      .eq('folder_id', id);

    if (fileCount && fileCount > 0) {
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더에 파일이 있어 삭제할 수 없습니다.' }, { status: 400 });
    }

    const { error } = await supabase.from('media_folder').delete().eq('id', id);

    if (error) {
      console.error('Folder delete error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '폴더 삭제 실패' }, { status: 500 });
    }

    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    await logActivity({
      admin_id: user.id,
      admin_name: user.name,
      action: ActivityAction.DELETE_FOLDER,
      target_type: 'media_folder',
      target_id: id,
      target_label: folder.name,
      before: { name: folder.name, path: folder.path, parent_id: folder.parent_id },
      ip_address: ip,
      user_agent: request.headers.get('user-agent') || undefined,
    });

    return NextResponse.json<ApiResponse>({ success: true, message: '폴더가 삭제되었습니다.' });
  } catch (err) {
    console.error('Folder delete error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
