'use client';

import { useState, useEffect } from 'react';
import { API } from '@/constants';
import { Menu } from '@/types/menu';
import { ApiResponse } from '@/types/auth';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface MenuFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menu: Menu | null;
  allMenus: Menu[];
  onSuccess: () => void;
}

function getDescendantIds(menuId: string, menus: Menu[]): Set<string> {
  const ids = new Set<string>();
  const queue = [menuId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    ids.add(current);
    for (const m of menus) {
      if (m.parent_id === current && !ids.has(m.id)) {
        queue.push(m.id);
      }
    }
  }
  return ids;
}

export function MenuFormDialog({ open, onOpenChange, menu, allMenus, onSuccess }: MenuFormDialogProps) {
  const isEdit = !!menu;

  const [name, setName] = useState('');
  const [path, setPath] = useState('');
  const [icon, setIcon] = useState('');
  const [parentId, setParentId] = useState<string>('none');
  const [sortOrder, setSortOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      if (menu) {
        setName(menu.name);
        setPath(menu.path || '');
        setIcon(menu.icon || '');
        setParentId(menu.parent_id || 'none');
        setSortOrder(menu.sort_order);
        setIsActive(menu.is_active);
      } else {
        setName('');
        setPath('');
        setIcon('');
        setParentId('none');
        setSortOrder(0);
        setIsActive(true);
      }
      setErrors({});
    }
  }, [open, menu]);

  // Filter out self and descendants for parent selection
  const parentOptions = allMenus.filter((m) => {
    if (!menu) return true;
    const excludeIds = getDescendantIds(menu.id, allMenus);
    return !excludeIds.has(m.id);
  });

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = '메뉴 이름을 입력해주세요.';
    if (!path.trim()) newErrors.path = '경로를 입력해주세요.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const url = isEdit ? `${API.MENUS}/${menu!.id}` : API.MENUS;
      const method = isEdit ? 'PUT' : 'POST';

      const body: Record<string, unknown> = {
        name,
        path: path || undefined,
        icon: icon || undefined,
        parent_id: parentId === 'none' ? null : parentId,
        sort_order: sortOrder,
        is_active: isActive,
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data: ApiResponse = await res.json();

      if (data.success) {
        toast.success(isEdit ? '메뉴가 수정되었습니다.' : '메뉴가 생성되었습니다.');
        onSuccess();
      } else {
        toast.error(data.error || '처리에 실패했습니다.');
      }
    } catch {
      toast.error('처리 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? '메뉴 수정' : '메뉴 추가'}</DialogTitle>
          <DialogDescription>
            {isEdit ? '메뉴 정보를 수정합니다.' : '새 메뉴를 추가합니다.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="menu_name">메뉴 이름 *</Label>
            <Input
              id="menu_name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="메뉴 이름"
              disabled={isLoading}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="menu_path">경로 *</Label>
            <Input
              id="menu_path"
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="/example"
              disabled={isLoading}
            />
            {errors.path && <p className="text-xs text-destructive">{errors.path}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="menu_icon">아이콘</Label>
              <Input
                id="menu_icon"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="LayoutDashboard"
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sort_order">정렬 순서</Label>
              <Input
                id="sort_order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="parent_menu">상위 메뉴</Label>
            <Select value={parentId} onValueChange={setParentId} disabled={isLoading}>
              <SelectTrigger>
                <SelectValue placeholder="상위 메뉴 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">없음 (최상위)</SelectItem>
                {parentOptions.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="is_active"
              checked={isActive}
              onCheckedChange={setIsActive}
              disabled={isLoading}
            />
            <Label htmlFor="is_active">활성 상태</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              취소
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? '수정' : '생성'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
