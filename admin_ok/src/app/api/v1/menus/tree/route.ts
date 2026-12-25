export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { ApiResponse } from '@/types/auth';
import { Menu, MenuTreeItem } from '@/types/menu';

function buildTree(menus: Menu[]): MenuTreeItem[] {
  const map = new Map<string, MenuTreeItem>();
  const roots: MenuTreeItem[] = [];

  // Create tree items
  for (const menu of menus) {
    map.set(menu.id, { ...menu, children: [] });
  }

  // Build hierarchy
  for (const menu of menus) {
    const node = map.get(menu.id)!;
    if (menu.parent_id && map.has(menu.parent_id)) {
      map.get(menu.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json<ApiResponse>({ success: false, error: '인증이 필요합니다.' }, { status: 401 });
    }

    const supabase = createAdminSupabaseClient();

    const { data, error } = await supabase
      .from('menu')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('Menu tree error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 트리 조회 실패' }, { status: 500 });
    }

    const tree = buildTree(data as Menu[]);
    return NextResponse.json<ApiResponse>({ success: true, data: tree });
  } catch (err) {
    console.error('Menu tree error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
