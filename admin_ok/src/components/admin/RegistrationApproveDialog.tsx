'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { API } from '@/constants';
import { Admin } from '@/types/admin';
import { ApiResponse } from '@/types/auth';

interface RoleOption {
  id: string;
  name: string;
}

interface RegistrationApproveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  admin: Admin | null;
  onConfirm: (roleId: string) => void;
  isLoading?: boolean;
}

export function RegistrationApproveDialog({
  open,
  onOpenChange,
  admin,
  onConfirm,
  isLoading = false,
}: RegistrationApproveDialogProps) {
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState('');

  useEffect(() => {
    async function fetchRoles() {
      try {
        const res = await fetch(API.ROLES);
        const data: ApiResponse<RoleOption[]> = await res.json();
        if (data.success && data.data) {
          setRoles(data.data.filter((r) => r.name !== 'superadmin'));
        }
      } catch {
        // ignore
      }
    }
    if (open) {
      fetchRoles();
      // Pre-select requested role if available
      setSelectedRoleId(admin?.requested_role_id || '');
    }
  }, [open, admin]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoleId) return;
    onConfirm(selectedRoleId);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>가입 승인</DialogTitle>
          <DialogDescription>
            신청자에게 부여할 역할을 선택해주세요.
          </DialogDescription>
        </DialogHeader>
        {admin && (
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/50 p-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">이름</span>
                  <span className="font-medium">{admin.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">아이디</span>
                  <span>{admin.login_id}</span>
                </div>
                {admin.email && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">이메일</span>
                    <span>{admin.email}</span>
                  </div>
                )}
                {admin.memo && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">부서</span>
                    <span>{admin.memo}</span>
                  </div>
                )}
                {admin.requested_role?.name && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">희망 역할</span>
                    <span>{admin.requested_role.name}</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>부여할 역할 <span className="text-destructive">*</span></Label>
                <Select value={selectedRoleId} onValueChange={setSelectedRoleId} disabled={isLoading}>
                  <SelectTrigger>
                    <SelectValue placeholder="역할 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                취소
              </Button>
              <Button type="submit" disabled={isLoading || !selectedRoleId}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                승인
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
