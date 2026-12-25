'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AlertCircle, Loader2, UserPlus, CheckCircle, XCircle } from 'lucide-react';
import { API } from '@/constants';
import { ApiResponse } from '@/types/auth';

interface RoleOption {
  id: string;
  name: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    login_id: '',
    password: '',
    password_confirm: '',
    name: '',
    email: '',
    phone: '',
    department: '',
    requested_role_id: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [roles, setRoles] = useState<RoleOption[]>([]);

  // Duplicate check states
  const [loginIdAvailable, setLoginIdAvailable] = useState<boolean | null>(null);
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const [checkingLoginId, setCheckingLoginId] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);

  // Fetch available roles
  useEffect(() => {
    async function fetchRoles() {
      try {
        const res = await fetch(API.ROLES);
        const data: ApiResponse<RoleOption[]> = await res.json();
        if (data.success && data.data) {
          // Exclude superadmin from selectable roles
          setRoles(data.data.filter((r) => r.name !== 'superadmin'));
        }
      } catch {
        // Roles are optional for registration
      }
    }
    fetchRoles();
  }, []);

  // Debounced login_id check
  const checkLoginId = useCallback(async (value: string) => {
    if (value.length < 4) { setLoginIdAvailable(null); return; }
    setCheckingLoginId(true);
    try {
      const res = await fetch(`${API.PUBLIC.CHECK_LOGIN_ID}?login_id=${encodeURIComponent(value)}`);
      const data: ApiResponse<{ available: boolean }> = await res.json();
      if (data.success && data.data) {
        setLoginIdAvailable(data.data.available);
      }
    } catch {
      setLoginIdAvailable(null);
    } finally {
      setCheckingLoginId(false);
    }
  }, []);

  // Debounced email check
  const checkEmail = useCallback(async (value: string) => {
    if (!value || !value.includes('@')) { setEmailAvailable(null); return; }
    setCheckingEmail(true);
    try {
      const res = await fetch(`${API.PUBLIC.CHECK_EMAIL}?email=${encodeURIComponent(value)}`);
      const data: ApiResponse<{ available: boolean }> = await res.json();
      if (data.success && data.data) {
        setEmailAvailable(data.data.available);
      }
    } catch {
      setEmailAvailable(null);
    } finally {
      setCheckingEmail(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => checkLoginId(formData.login_id), 300);
    return () => clearTimeout(timer);
  }, [formData.login_id, checkLoginId]);

  useEffect(() => {
    const timer = setTimeout(() => checkEmail(formData.email), 300);
    return () => clearTimeout(timer);
  }, [formData.email, checkEmail]);

  const setValue = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.login_id.length < 4) {
      setError('아이디는 4자 이상이어야 합니다.');
      return;
    }
    if (formData.password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.');
      return;
    }
    if (formData.password !== formData.password_confirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }
    if (formData.name.length < 2) {
      setError('이름은 2자 이상이어야 합니다.');
      return;
    }
    if (loginIdAvailable === false) {
      setError('이미 사용 중인 아이디입니다.');
      return;
    }
    if (emailAvailable === false) {
      setError('이미 사용 중인 이메일입니다.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(API.PUBLIC.REGISTER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          login_id: formData.login_id,
          password: formData.password,
          name: formData.name,
          email: formData.email || undefined,
          phone: formData.phone || undefined,
          department: formData.department || undefined,
          requested_role_id: formData.requested_role_id || undefined,
        }),
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.error || '가입 신청에 실패했습니다.');
      }
    } catch {
      setError('처리 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="w-full">
        <div className="rounded-2xl border bg-white shadow-sm p-8">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 shadow-lg">
              <CheckCircle className="h-7 w-7 text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">가입 신청 완료</h2>
            <p className="text-sm text-gray-500 mt-2">
              관리자 승인 후 로그인할 수 있습니다.<br />
              승인까지 시간이 소요될 수 있습니다.
            </p>
            <Button className="mt-6 w-full" onClick={() => router.push('/login')}>
              로그인 페이지로 이동
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="rounded-2xl border bg-white shadow-sm p-8">
        <div className="text-center mb-6">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <UserPlus className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">가입 신청</h2>
          <p className="text-sm text-gray-500 mt-1">관리자 계정을 신청하세요</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive" className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label>아이디 <span className="text-destructive">*</span></Label>
            <div className="relative">
              <Input
                value={formData.login_id}
                onChange={(e) => setValue('login_id', e.target.value)}
                placeholder="4자 이상"
                disabled={isLoading}
              />
              {formData.login_id.length >= 4 && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {checkingLoginId ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : loginIdAvailable === true ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : loginIdAvailable === false ? (
                    <XCircle className="h-4 w-4 text-destructive" />
                  ) : null}
                </span>
              )}
            </div>
            {loginIdAvailable === false && (
              <p className="text-xs text-destructive">이미 사용 중인 아이디입니다.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>비밀번호 <span className="text-destructive">*</span></Label>
            <Input
              type="password"
              value={formData.password}
              onChange={(e) => setValue('password', e.target.value)}
              placeholder="8자 이상"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-1.5">
            <Label>비밀번호 확인 <span className="text-destructive">*</span></Label>
            <Input
              type="password"
              value={formData.password_confirm}
              onChange={(e) => setValue('password_confirm', e.target.value)}
              placeholder="비밀번호 재입력"
              disabled={isLoading}
            />
            {formData.password_confirm && formData.password !== formData.password_confirm && (
              <p className="text-xs text-destructive">비밀번호가 일치하지 않습니다.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>이름 <span className="text-destructive">*</span></Label>
            <Input
              value={formData.name}
              onChange={(e) => setValue('name', e.target.value)}
              placeholder="이름"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-1.5">
            <Label>이메일</Label>
            <div className="relative">
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setValue('email', e.target.value)}
                placeholder="email@example.com"
                disabled={isLoading}
              />
              {formData.email && formData.email.includes('@') && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {checkingEmail ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : emailAvailable === true ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : emailAvailable === false ? (
                    <XCircle className="h-4 w-4 text-destructive" />
                  ) : null}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>전화번호</Label>
            <Input
              value={formData.phone}
              onChange={(e) => setValue('phone', e.target.value)}
              placeholder="010-0000-0000"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-1.5">
            <Label>부서</Label>
            <Input
              value={formData.department}
              onChange={(e) => setValue('department', e.target.value)}
              placeholder="소속 부서"
              disabled={isLoading}
            />
          </div>

          {roles.length > 0 && (
            <div className="space-y-1.5">
              <Label>희망 역할</Label>
              <Select value={formData.requested_role_id} onValueChange={(v) => setValue('requested_role_id', v)} disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="역할 선택 (선택사항)" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <Button type="submit" className="w-full h-11 text-sm font-medium" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            가입 신청
          </Button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          이미 계정이 있으신가요?{' '}
          <a href="/login" className="text-primary font-medium hover:underline">
            로그인
          </a>
        </p>
      </div>
    </div>
  );
}
