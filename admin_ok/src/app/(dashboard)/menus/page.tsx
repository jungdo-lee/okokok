'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { API } from '@/constants';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { useMenuStore } from '@/stores/menuStore';
import { Menu, MenuTreeItem, MenuReorderItem } from '@/types/menu';
import { ApiResponse } from '@/types/auth';
import { MenuFormDialog } from '@/components/menu/MenuFormDialog';
import { DraggableMenuTree } from '@/components/menu/DraggableMenuTree';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function MenusPage() {
  const router = useRouter();
  const { hasAccess } = useMenuAccess('/menus');

  const [tree, setTree] = useState<MenuTreeItem[]>([]);
  const [allMenus, setAllMenus] = useState<Menu[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [editMenu, setEditMenu] = useState<Menu | null>(null);
  const [deleteMenu, setDeleteMenu] = useState<Menu | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchMenuTree = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(API.MENU_TREE);
      const data: ApiResponse<MenuTreeItem[]> = await res.json();
      if (data.success && data.data) {
        setTree(data.data);
      }

      // Also fetch flat list for form dialog parent selection
      const flatRes = await fetch(`${API.MENUS}?limit=100`);
      const flatData: ApiResponse<{ data: Menu[] }> = await flatRes.json();
      if (flatData.success && flatData.data) {
        setAllMenus(flatData.data.data);
      }
    } catch {
      toast.error('메뉴 목록을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasAccess) {
      router.push('/');
      return;
    }
    fetchMenuTree();
  }, [hasAccess, router, fetchMenuTree]);

  const handleReorder = async (items: MenuReorderItem[]) => {
    try {
      const res = await fetch(API.MENU_REORDER, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('메뉴 순서가 변경되었습니다.');
        fetchMenuTree();
        useMenuStore.getState().refreshMenus();
      } else {
        toast.error(data.error || '순서 변경에 실패했습니다.');
      }
    } catch {
      toast.error('순서 변경 중 오류가 발생했습니다.');
    }
  };

  const handleEdit = (menu: Menu) => {
    setEditMenu(menu);
    setFormOpen(true);
  };

  const handleCreate = () => {
    setEditMenu(null);
    setFormOpen(true);
  };

  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditMenu(null);
    fetchMenuTree();
    useMenuStore.getState().refreshMenus();
  };

  const handleDelete = async () => {
    if (!deleteMenu) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API.MENUS}/${deleteMenu.id}`, { method: 'DELETE' });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('메뉴가 삭제되었습니다.');
        setDeleteMenu(null);
        fetchMenuTree();
        useMenuStore.getState().refreshMenus();
      } else {
        toast.error(data.error || '삭제에 실패했습니다.');
      }
    } catch {
      toast.error('삭제 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (!hasAccess) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">메뉴 관리</h1>
          <p className="text-sm text-muted-foreground mt-1">
            메뉴를 추가, 수정, 삭제하고 드래그로 순서를 변경할 수 있습니다.
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          메뉴 추가
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : tree.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <p className="text-muted-foreground">등록된 메뉴가 없습니다.</p>
          <Button variant="outline" className="mt-4" onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            첫 메뉴 추가하기
          </Button>
        </div>
      ) : (
        <DraggableMenuTree
          tree={tree}
          onReorder={handleReorder}
          onEdit={handleEdit}
          onDelete={(menu) => setDeleteMenu(menu)}
        />
      )}

      <MenuFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditMenu(null);
        }}
        menu={editMenu}
        allMenus={allMenus}
        onSuccess={handleFormSuccess}
      />

      <ConfirmDialog
        open={!!deleteMenu}
        onOpenChange={(open) => !open && setDeleteMenu(null)}
        title="메뉴 삭제"
        description={`"${deleteMenu?.name}" 메뉴를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`}
        confirmLabel="삭제"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </div>
  );
}
