'use client';

import { useMemo } from 'react';
import { useMenuStore } from '@/stores/menuStore';
import type { MenuTreeItem } from '@/types/menu';

/** 메뉴 트리에서 특정 경로(또는 하위 경로)가 존재하는지 재귀 확인 */
function hasMenuPath(menus: MenuTreeItem[], path: string): boolean {
  for (const menu of menus) {
    if (menu.path === path) return true;
    if (menu.path && path.startsWith(menu.path + '/')) return true;
    if (menu.children?.length && hasMenuPath(menu.children, path)) return true;
  }
  return false;
}

/**
 * DB 기반 메뉴 권한 확인 훅.
 * role_menu 테이블에서 로드된 메뉴 목록에 해당 경로가 포함되어 있는지 확인한다.
 * SUPERADMIN은 모든 메뉴가 로드되므로 자동으로 접근 가능.
 */
export function useMenuAccess(path: string) {
  const { menus, isLoaded, isLoading } = useMenuStore();

  const hasAccess = useMemo(
    () => isLoaded && hasMenuPath(menus, path),
    [menus, isLoaded, path]
  );

  return { hasAccess, isLoaded, isLoading };
}
