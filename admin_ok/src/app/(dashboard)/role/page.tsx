'use client';

import { useState, useEffect, useCallback } from 'react';
import { API } from '@/constants';
import { Role } from '@/types/role';
import { ApiResponse } from '@/types/auth';
import { usePermission } from '@/hooks/usePermission';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function RoleManagementPage() {
  const { canManageRoles } = usePermission();
  const [roles, setRoles] = useState<Role[]>([]);
  const [filteredRoles, setFilteredRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    level: 0,
    is_active: true,
  });

  const fetchRoles = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(API.ROLES);
      const data: ApiResponse<Role[]> = await res.json();
      if (data.success && data.data) {
        setRoles(data.data);
        setFilteredRoles(data.data);
      } else {
        toast.error(data.error || '역할 목록을 불러오지 못했습니다.');
      }
    } catch {
      toast.error('역할 목록을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  useEffect(() => {
    if (search.trim() === '') {
      setFilteredRoles(roles);
    } else {
      const lowerSearch = search.toLowerCase();
      setFilteredRoles(
        roles.filter(
          (role) =>
            role.name.toLowerCase().includes(lowerSearch) ||
            role.code.toLowerCase().includes(lowerSearch) ||
            (role.description && role.description.toLowerCase().includes(lowerSearch))
        )
      );
    }
  }, [search, roles]);

  const openCreate = () => {
    setEditingRole(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      level: 0,
      is_active: true,
    });
    setFormOpen(true);
  };

  const openEdit = (role: Role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      code: role.code,
      description: role.description || '',
      level: role.level,
      is_active: role.is_active,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const url = editingRole
        ? `${API.ROLES}/${editingRole.id}`
        : API.ROLES;
      const method = editingRole ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data: ApiResponse = await res.json();

      if (data.success) {
        toast.success(editingRole ? '역할이 수정되었습니다.' : '역할이 생성되었습니다.');
        setFormOpen(false);
        setEditingRole(null);
        fetchRoles();
      } else {
        toast.error(data.error || '작업에 실패했습니다.');
      }
    } catch {
      toast.error('작업 처리 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`${API.ROLES}/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const data: ApiResponse = await res.json();

      if (data.success) {
        toast.success('역할이 삭제되었습니다.');
        setDeleteTarget(null);
        fetchRoles();
      } else {
        toast.error(data.error || '삭제에 실패했습니다.');
      }
    } catch {
      toast.error('삭제 처리 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">역할 관리</h2>
          <p className="text-sm text-muted-foreground">
            전체 {roles.length}개의 역할
          </p>
        </div>
        {canManageRoles && (
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            역할 등록
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="이름, 코드 또는 설명 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>이름</TableHead>
              <TableHead>코드</TableHead>
              <TableHead>설명</TableHead>
              <TableHead className="w-24">레벨</TableHead>
              <TableHead className="w-24">시스템</TableHead>
              <TableHead className="w-24">상태</TableHead>
              {canManageRoles && <TableHead className="w-24">관리</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: canManageRoles ? 7 : 6 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : filteredRoles.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canManageRoles ? 7 : 6}
                  className="h-24 text-center text-muted-foreground"
                >
                  {search ? '검색 결과가 없습니다.' : '역할이 없습니다.'}
                </TableCell>
              </TableRow>
            ) : (
              filteredRoles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">{role.name}</TableCell>
                  <TableCell>
                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                      {role.code}
                    </code>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {role.description || '-'}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline">{role.level}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {role.is_system ? (
                      <Badge variant="secondary">시스템</Badge>
                    ) : (
                      <Badge variant="outline">일반</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {role.is_active ? (
                      <Badge variant="default">활성</Badge>
                    ) : (
                      <Badge variant="secondary">비활성</Badge>
                    )}
                  </TableCell>
                  {canManageRoles && (
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(role)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {!role.is_system && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget(role)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRole ? '역할 수정' : '역할 등록'}
            </DialogTitle>
            <DialogDescription>
              {editingRole
                ? '역할 정보를 수정합니다.'
                : '새로운 역할을 등록합니다.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">역할 이름 *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="예: 편집자"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="code">역할 코드 *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value })
                }
                placeholder="예: editor"
                required
                disabled={editingRole?.is_system}
              />
              {editingRole?.is_system && (
                <p className="text-xs text-muted-foreground">
                  시스템 역할의 코드는 변경할 수 없습니다.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="level">레벨 *</Label>
              <Input
                id="level"
                type="number"
                value={formData.level}
                onChange={(e) =>
                  setFormData({ ...formData, level: parseInt(e.target.value, 10) })
                }
                placeholder="예: 20"
                required
              />
              <p className="text-xs text-muted-foreground">
                숫자가 높을수록 높은 권한을 의미합니다.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">설명</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="역할에 대한 설명"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="is_active">활성 상태</Label>
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                disabled={isSubmitting}
              >
                취소
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? '처리 중...' : editingRole ? '수정' : '등록'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>역할 삭제</DialogTitle>
            <DialogDescription>
              {deleteTarget && (
                <>
                  <strong>{deleteTarget.name}</strong> ({deleteTarget.code}) 역할을
                  삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              취소
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
