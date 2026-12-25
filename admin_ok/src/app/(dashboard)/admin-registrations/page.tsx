'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, differenceInHours } from 'date-fns';
import { API, PAGINATION, STATUS_LABELS, STATUS_VARIANTS } from '@/constants';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { Admin } from '@/types/admin';
import { AdminStatus } from '@/types';
import { ApiResponse } from '@/types/auth';
import { ReasonDialog } from '@/components/common/ReasonDialog';
import { RegistrationApproveDialog } from '@/components/admin/RegistrationApproveDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CheckCircle, XCircle, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminRegistrationsPage() {
  const { hasAccess } = useMenuAccess('/admin-registrations');
  const [items, setItems] = useState<Admin[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending_approval');

  const [approveTarget, setApproveTarget] = useState<Admin | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Admin | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchItems = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGINATION.DEFAULT_LIMIT),
      });
      if (statusFilter && statusFilter !== 'all') {
        params.set('status', statusFilter);
      }
      const res = await fetch(`${API.REGISTRATIONS}?${params}`);
      const data: ApiResponse = await res.json();
      if (data.success && data.data) {
        const result = data.data as { data: Admin[]; total: number; page: number; total_pages: number };
        setItems(result.data);
        setTotal(result.total);
        setTotalPages(result.total_pages);
      }
    } catch {
      toast.error('목록을 불러올 수 없습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    if (hasAccess) fetchItems();
  }, [fetchItems, hasAccess]);

  const handleApprove = async (roleId: string) => {
    if (!approveTarget) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API.REGISTRATIONS}/${approveTarget.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role_id: roleId }),
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('승인되었습니다.');
        setApproveTarget(null);
        fetchItems();
      } else {
        toast.error(data.error || '처리에 실패했습니다.');
      }
    } catch {
      toast.error('오류가 발생했습니다.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (reason: string) => {
    if (!rejectTarget) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API.REGISTRATIONS}/${rejectTarget.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('거절되었습니다.');
        setRejectTarget(null);
        fetchItems();
      } else {
        toast.error(data.error || '처리에 실패했습니다.');
      }
    } catch {
      toast.error('오류가 발생했습니다.');
    } finally {
      setActionLoading(false);
    }
  };

  if (!hasAccess) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        접근 권한이 없습니다.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <UserPlus className="h-6 w-6" />
          <h1 className="text-2xl font-bold">가입 신청 관리</h1>
          {total > 0 && <Badge variant="outline">{total}건</Badge>}
        </div>
        <div className="w-44">
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체</SelectItem>
              <SelectItem value="pending_approval">승인 대기</SelectItem>
              <SelectItem value="active">승인됨</SelectItem>
              <SelectItem value="rejected">거절됨</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>이름</TableHead>
              <TableHead>아이디</TableHead>
              <TableHead>이메일</TableHead>
              <TableHead>부서</TableHead>
              <TableHead>희망 역할</TableHead>
              <TableHead>상태</TableHead>
              <TableHead>신청일시</TableHead>
              <TableHead>경과</TableHead>
              <TableHead className="w-32">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 9 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                  가입 신청이 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const hours = differenceInHours(new Date(), new Date(item.created_at));
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-sm">{item.login_id}</TableCell>
                    <TableCell className="text-sm">{item.email || '-'}</TableCell>
                    <TableCell className="text-sm">{item.memo || '-'}</TableCell>
                    <TableCell className="text-sm">
                      {item.requested_role?.name || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANTS[item.status] || 'secondary'}>
                        {STATUS_LABELS[item.status] || item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(item.created_at), 'yyyy-MM-dd HH:mm')}
                    </TableCell>
                    <TableCell>
                      <span className={`text-sm ${hours > 24 ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                        {hours}h
                      </span>
                    </TableCell>
                    <TableCell>
                      {item.status === AdminStatus.PENDING_APPROVAL && (
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="default"
                            className="h-7 text-xs"
                            onClick={() => setApproveTarget(item)}
                          >
                            <CheckCircle className="mr-1 h-3 w-3" />
                            승인
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 text-xs"
                            onClick={() => setRejectTarget(item)}
                          >
                            <XCircle className="mr-1 h-3 w-3" />
                            거절
                          </Button>
                        </div>
                      )}
                      {item.status === AdminStatus.REJECTED && item.rejection_reason && (
                        <span className="text-xs text-destructive" title={item.rejection_reason}>
                          거절됨
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">총 {total}건</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">{page} / {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <RegistrationApproveDialog
        open={!!approveTarget}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        admin={approveTarget}
        onConfirm={handleApprove}
        isLoading={actionLoading}
      />

      <ReasonDialog
        open={!!rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="가입 거절"
        description="거절 사유를 입력해주세요."
        placeholder="거절 사유를 입력해주세요 (최소 5자)"
        minLength={5}
        confirmLabel="거절"
        variant="destructive"
        onConfirm={handleReject}
        isLoading={actionLoading}
      />
    </div>
  );
}
