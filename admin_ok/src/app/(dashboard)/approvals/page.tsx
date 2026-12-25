'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, differenceInHours } from 'date-fns';
import { API, PAGINATION } from '@/constants';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { ApprovalListItem } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import { ReasonDialog } from '@/components/common/ReasonDialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CheckCircle, XCircle, ChevronLeft, ChevronRight, ClipboardCheck } from 'lucide-react';
import { toast } from 'sonner';
export default function ApprovalsPage() {
  const { hasAccess } = useMenuAccess('/approvals');
  const [items, setItems] = useState<ApprovalListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [approveTarget, setApproveTarget] = useState<ApprovalListItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ApprovalListItem | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchItems = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGINATION.DEFAULT_LIMIT),
      });
      const res = await fetch(`${API.APPROVALS}?${params}`);
      const data: ApiResponse = await res.json();
      if (data.success && data.data) {
        const result = data.data as { data: ApprovalListItem[]; total: number; page: number; total_pages: number };
        setItems(result.data);
        setTotal(result.total);
        setTotalPages(result.total_pages);
      }
    } catch {
      toast.error('승인 목록을 불러올 수 없습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (hasAccess) fetchItems();
  }, [fetchItems, hasAccess]);

  const handleApprove = async () => {
    if (!approveTarget) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${API.CONTENTS}/${approveTarget.id}/approve`, { method: 'POST' });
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
      const res = await fetch(`${API.CONTENTS}/${rejectTarget.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('반려되었습니다.');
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
      <div className="flex items-center gap-3">
        <ClipboardCheck className="h-6 w-6" />
        <h1 className="text-2xl font-bold">승인 대기</h1>
        {total > 0 && (
          <Badge variant="outline">{total}건</Badge>
        )}
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>컨텐츠 유형</TableHead>
              <TableHead>제목/데이터</TableHead>
              <TableHead>요청자</TableHead>
              <TableHead>요청일시</TableHead>
              <TableHead>경과</TableHead>
              <TableHead className="w-32">관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  승인 대기 중인 컨텐츠가 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const firstField = Object.values(item.data)[0];
                const title = typeof firstField === 'string' ? firstField : JSON.stringify(firstField);
                const hours = differenceInHours(new Date(), new Date(item.created_at));

                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Badge variant="secondary">{item.content_type?.name || '-'}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {title || '-'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {item.creator?.name || '-'}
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
                          반려
                        </Button>
                      </div>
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

      <ConfirmDialog
        open={!!approveTarget}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        title="컨텐츠 승인"
        description="이 컨텐츠를 승인하시겠습니까?"
        confirmLabel="승인"
        onConfirm={handleApprove}
        isLoading={actionLoading}
      />

      <ReasonDialog
        open={!!rejectTarget}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="컨텐츠 반려"
        description="반려 사유를 입력해주세요."
        placeholder="반려 사유를 상세히 입력해주세요 (최소 10자)"
        minLength={10}
        confirmLabel="반려"
        variant="destructive"
        onConfirm={handleReject}
        isLoading={actionLoading}
      />
    </div>
  );
}
