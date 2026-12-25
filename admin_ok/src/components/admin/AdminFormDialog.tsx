'use client';

import { useState, useEffect } from 'react';
import { API, ROLE_LABELS, STATUS_LABELS } from '@/constants';
import { AdminStatus, RoleName } from '@/types';
import { Admin } from '@/types/admin';
import { Role } from '@/types/role';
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
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface AdminFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  admin: Admin | null;
  roles: Role[];
  onSuccess: () => void;
}

export function AdminFormDialog({ open, onOpenChange, admin, roles, onSuccess }: AdminFormDialogProps) {
  const isEdit = !!admin;

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [roleId, setRoleId] = useState('');
  const [status, setStatus] = useState<AdminStatus>(AdminStatus.ACTIVE);
  const [memo, setMemo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      if (admin) {
        setLoginId(admin.login_id);
        setPassword('');
        setName(admin.name);
        setEmail(admin.email || '');
        setPhone(admin.phone || '');
        setRoleId(admin.role_id || '');
        setStatus(admin.status);
        setMemo(admin.memo || '');
      } else {
        setLoginId('');
        setPassword('');
        setName('');
        setEmail('');
        setPhone('');
        setRoleId(roles[0]?.id || '');
        setStatus(AdminStatus.ACTIVE);
        setMemo('');
      }
      setErrors({});
    }
  }, [open, admin, roles]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!isEdit && !loginId.trim()) newErrors.loginId = '아이디를 입력해주세요.';
    if (!isEdit && !password.trim()) newErrors.password = '비밀번호를 입력해주세요.';
    if (!isEdit && password.length > 0 && password.length < 6) newErrors.password = '비밀번호는 6자 이상이어야 합니다.';
    if (isEdit && password.length > 0 && password.length < 6) newErrors.password = '비밀번호는 6자 이상이어야 합니다.';
    if (!name.trim()) newErrors.name = '이름을 입력해주세요.';
    if (!roleId) newErrors.roleId = '역할을 선택해주세요.';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const url = isEdit ? `${API.ADMINS}/${admin!.id}` : API.ADMINS;
      const method = isEdit ? 'PUT' : 'POST';

      const body: Record<string, unknown> = {
        name,
        role_id: roleId,
        email: email || undefined,
        phone: phone || undefined,
        memo: memo || undefined,
      };

      if (!isEdit) {
        body.login_id = loginId;
        body.password = password;
      } else {
        if (password) body.password = password;
        body.status = status;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data: ApiResponse = await res.json();

      if (data.success) {
        toast.success(isEdit ? '관리자가 수정되었습니다.' : '관리자가 생성되었습니다.');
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
          <DialogTitle>{isEdit ? '관리자 수정' : '관리자 추가'}</DialogTitle>
          <DialogDescription>
            {isEdit ? '관리자 정보를 수정합니다.' : '새 관리자 계정을 생성합니다.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEdit && (
            <div className="space-y-2">
              <Label htmlFor="login_id">아이디 *</Label>
              <Input
                id="login_id"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="로그인 아이디"
                disabled={isLoading}
              />
              {errors.loginId && <p className="text-xs text-destructive">{errors.loginId}</p>}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">
              {isEdit ? '비밀번호 (변경 시에만 입력)' : '비밀번호 *'}
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isEdit ? '변경할 비밀번호' : '비밀번호'}
              disabled={isLoading}
            />
            {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">이름 *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="관리자 이름"
              disabled={isLoading}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="email">이메일</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="이메일"
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">연락처</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="연락처"
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">역할 *</Label>
            <Select value={roleId} onValueChange={setRoleId} disabled={isLoading}>
              <SelectTrigger>
                <SelectValue placeholder="역할 선택" />
              </SelectTrigger>
              <SelectContent>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {ROLE_LABELS[role.name as RoleName] || role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.roleId && <p className="text-xs text-destructive">{errors.roleId}</p>}
          </div>

          {isEdit && (
            <div className="space-y-2">
              <Label htmlFor="status">상태</Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as AdminStatus)}
                disabled={isLoading}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="memo">메모</Label>
            <Input
              id="memo"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="메모"
              disabled={isLoading}
            />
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
