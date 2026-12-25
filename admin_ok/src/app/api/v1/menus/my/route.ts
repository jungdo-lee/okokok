export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthUser } from '@/lib/auth';
import { RoleName } from '@/types';
import { ApiResponse } from '@/types/auth';
import { Menu, MenuTreeItem } from '@/types/menu';

function buildTree(menus: Menu[]): MenuTreeItem[] {
  const map = new Map<string, MenuTreeItem>();
  const roots: MenuTreeItem[] = [];

  for (const menu of menus) {
    map.set(menu.id, { ...menu, children: [] });
  }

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

    // superadmin sees all active menus
    if (user.role === RoleName.SUPERADMIN) {
      const { data, error } = await supabase
        .from('menu')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (error) {
        console.error('My menu error:', error);
        return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 조회 실패' }, { status: 500 });
      }

      const tree = buildTree(data as Menu[]);
      return NextResponse.json<ApiResponse>({ success: true, data: tree });
    }

    // Other roles: get menus assigned to their role
    const { data, error } = await supabase
      .from('role_menu')
      .select('menu:menu_id(*)')
      .eq('role_id', user.role_id);

    if (error) {
      console.error('My menu error:', error);
      return NextResponse.json<ApiResponse>({ success: false, error: '메뉴 조회 실패' }, { status: 500 });
    }

    const menus: Menu[] = (data || [])
      .map((rm: { menu: unknown }) => rm.menu as Menu)
      .filter((m) => m && m.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);

    // Include parent menus that are needed for tree structure
    const menuIds = new Set(menus.map((m) => m.id));
    const parentIds = menus
      .map((m) => m.parent_id)
      .filter((id): id is string => id !== null && !menuIds.has(id));

    if (parentIds.length > 0) {
      const { data: parents } = await supabase
        .from('menu')
        .select('*')
        .in('id', parentIds)
        .eq('is_active', true);

      if (parents) {
        menus.push(...(parents as Menu[]));
        menus.sort((a, b) => a.sort_order - b.sort_order);
      }
    }

    const tree = buildTree(menus);
    return NextResponse.json<ApiResponse>({ success: true, data: tree });
  } catch (err) {
    console.error('My menu error:', err);
    return NextResponse.json<ApiResponse>({ success: false, error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
