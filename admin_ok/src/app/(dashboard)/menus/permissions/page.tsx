'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { API, ROLE_LABELS } from '@/constants';
import { RoleName } from '@/types';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { useMenuStore } from '@/stores/menuStore';
import { MenuTreeItem, RoleMenuAssignment } from '@/types/menu';
import { Role } from '@/types/role';
import { ApiResponse } from '@/types/auth';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';

interface FlatMenuForMatrix {
  id: string;
  name: string;
  depth: number;
}

function flattenTreeForMatrix(items: MenuTreeItem[], depth: number = 0): FlatMenuForMatrix[] {
  const result: FlatMenuForMatrix[] = [];
  for (const item of items) {
    result.push({ id: item.id, name: item.name, depth });
    if (item.children && item.children.length > 0) {
      result.push(...flattenTreeForMatrix(item.children, depth + 1));
    }
  }
  return result;
}

export default function MenuPermissionsPage() {
  const router = useRouter();
  const { hasAccess } = useMenuAccess('/menus/permissions');

  const [roles, setRoles] = useState<Role[]>([]);
  const [menuTree, setMenuTree] = useState<MenuTreeItem[]>([]);
  const [assignments, setAssignments] = useState<Record<string, Set<string>>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);

      const [permRes, treeRes] = await Promise.all([
        fetch(API.MENU_PERMISSIONS),
        fetch(API.MENU_TREE),
      ]);

      const permData: ApiResponse<{ roles: Role[]; assignments: RoleMenuAssignment[] }> = await permRes.json();
      const treeData: ApiResponse<MenuTreeItem[]> = await treeRes.json();

      if (permData.success && permData.data) {
        setRoles(permData.data.roles);
        const assignMap: Record<string, Set<string>> = {};
        for (const a of permData.data.assignments) {
          assignMap[a.role_id] = new Set(a.menu_ids);
        }
        setAssignments(assignMap);
      }

      if (treeData.success && treeData.data) {
        setMenuTree(treeData.data);
      }
    } catch {
      toast.error('데이터를 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasAccess) {
      router.push('/');
      return;
    }
    fetchData();
  }, [hasAccess, router, fetchData]);

  const flatMenus = flattenTreeForMatrix(menuTree);

  const toggleMenu = (roleId: string, menuId: string) => {
    setAssignments((prev) => {
      const updated = { ...prev };
      const set = new Set(updated[roleId] || []);
      if (set.has(menuId)) {
        set.delete(menuId);
      } else {
        set.add(menuId);
      }
      updated[roleId] = set;
      return updated;
    });
  };

  const handleSave = async (roleId: string) => {
    setSavingRoleId(roleId);
    try {
      const menuIds = Array.from(assignments[roleId] || []);
      const res = await fetch(API.MENU_PERMISSIONS, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role_id: roleId, menu_ids: menuIds }),
      });

      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('권한이 저장되었습니다.');
        useMenuStore.getState().refreshMenus();
      } else {
        toast.error(data.error || '저장에 실패했습니다.');
      }
    } catch {
      toast.error('저장 중 오류가 발생했습니다.');
    } finally {
      setSavingRoleId(null);
    }
  };

  if (!hasAccess) return null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">권한 관리</h1>
          <p className="text-sm text-muted-foreground mt-1">역할별 메뉴 접근 권한을 관리합니다.</p>
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">권한 관리</h1>
        <p className="text-sm text-muted-foreground mt-1">
          역할별 메뉴 접근 권한을 관리합니다. superadmin은 항상 모든 메뉴에 접근 가능합니다.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">메뉴</th>
              {roles.map((role) => (
                <th key={role.id} className="px-4 py-3 text-center font-medium min-w-[100px]">
                  {ROLE_LABELS[role.name as RoleName] || role.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {flatMenus.map((menu) => (
              <tr key={menu.id} className="border-b last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <span style={{ paddingLeft: menu.depth * 20 }} className="inline-block">
                    {menu.depth > 0 && <span className="text-muted-foreground mr-1">└</span>}
                    {menu.name}
                  </span>
                </td>
                {roles.map((role) => {
                  const isSuperAdmin = role.name === RoleName.SUPERADMIN;
                  const isChecked = isSuperAdmin || (assignments[role.id]?.has(menu.id) ?? false);

                  return (
                    <td key={role.id} className="px-4 py-3 text-center">
                      <Checkbox
                        checked={isChecked}
                        disabled={isSuperAdmin}
                        onCheckedChange={() => toggleMenu(role.id, menu.id)}
                        className="mx-auto"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        {roles
          .filter((role) => role.name !== RoleName.SUPERADMIN)
          .map((role) => (
            <Button
              key={role.id}
              onClick={() => handleSave(role.id)}
              disabled={savingRoleId === role.id}
              size="sm"
            >
              {savingRoleId === role.id ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {ROLE_LABELS[role.name as RoleName] || role.name} 저장
            </Button>
          ))}
      </div>
    </div>
  );
}
