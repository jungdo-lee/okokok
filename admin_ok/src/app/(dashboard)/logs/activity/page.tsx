'use client';

import { useState, useEffect, useCallback } from 'react';
import { API, PAGINATION, ACTION_LABELS, TARGET_TYPE_LABELS, ACTION_VARIANTS } from '@/constants';
import { ActivityAction } from '@/types';
import { ActivityLog, ActivityLogListResponse, ActivityLogDetails } from '@/types/admin';
import { Admin } from '@/types/admin';
import { ApiResponse } from '@/types/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Search, Eye, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

const ACTION_OPTIONS = Object.values(ActivityAction).filter(
  a => a !== ActivityAction.LOGIN && a !== ActivityAction.LOGOUT,
);

const TARGET_TYPE_OPTIONS = Object.keys(TARGET_TYPE_LABELS);

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [adminFilter, setAdminFilter] = useState<string>('all');
  const [actionFilter, setActionFilter] = useState<string[]>([]);
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);
  const [admins, setAdmins] = useState<Pick<Admin, 'id' | 'name'>[]>([]);

  // Fetch admin list for filter
  useEffect(() => {
    fetch(`${API.ADMINS}?limit=100`)
      .then(res => res.json())
      .then((data: ApiResponse<{ data: Admin[] }>) => {
        if (data.success && data.data) {
          setAdmins(data.data.data.map(a => ({ id: a.id, name: a.name })));
        }
      })
      .catch(() => {});
  }, []);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGINATION.DEFAULT_LIMIT),
      });
      if (keyword) params.set('keyword', keyword);
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      if (adminFilter && adminFilter !== 'all') params.set('admin_id', adminFilter);
      if (actionFilter.length > 0) params.set('action', actionFilter.join(','));
      if (targetTypeFilter && targetTypeFilter !== 'all') params.set('target_type', targetTypeFilter);

      const res = await fetch(`${API.LOGS.ACTIVITY}?${params}`);
      const data: ApiResponse<ActivityLogListResponse> = await res.json();
      if (data.success && data.data) {
        setLogs(data.data.data);
        setTotal(data.data.total);
        setTotalPages(data.data.total_pages);
      }
    } catch {
      toast.error('활동 이력을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [page, keyword, startDate, endDate, adminFilter, actionFilter, targetTypeFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const toggleAction = (action: string) => {
    setActionFilter(prev =>
      prev.includes(action) ? prev.filter(a => a !== action) : [...prev, action],
    );
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">활동 이력</h2>
        <p className="text-sm text-muted-foreground">전체 {total}건</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="관리자명, 대상 검색"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-52 pl-9"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">검색</Button>
        </form>

        <Input
          type="date"
          value={startDate}
          onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
          className="w-40"
        />
        <span className="text-muted-foreground">~</span>
        <Input
          type="date"
          value={endDate}
          onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
          className="w-40"
        />

        <Select value={adminFilter} onValueChange={(v) => { setAdminFilter(v); setPage(1); }}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="관리자" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 관리자</SelectItem>
            {admins.map(a => (
              <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Filter className="h-3.5 w-3.5" />
              활동 유형
              {actionFilter.length > 0 && (
                <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">
                  {actionFilter.length}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 max-h-72 overflow-y-auto">
            {ACTION_OPTIONS.map(action => (
              <DropdownMenuCheckboxItem
                key={action}
                checked={actionFilter.includes(action)}
                onCheckedChange={() => toggleAction(action)}
              >
                {ACTION_LABELS[action] || action}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Select value={targetTypeFilter} onValueChange={(v) => { setTargetTypeFilter(v); setPage(1); }}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="대상 유형" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 유형</SelectItem>
            {TARGET_TYPE_OPTIONS.map(t => (
              <SelectItem key={t} value={t}>{TARGET_TYPE_LABELS[t]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>일시</TableHead>
              <TableHead>관리자</TableHead>
              <TableHead>활동</TableHead>
              <TableHead>대상 유형</TableHead>
              <TableHead>대상</TableHead>
              <TableHead>IP</TableHead>
              <TableHead className="w-16">상세</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  활동 이력이 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss')}
                  </TableCell>
                  <TableCell className="font-medium">{log.admin_name}</TableCell>
                  <TableCell>
                    <Badge variant={ACTION_VARIANTS[log.action] || 'secondary'}>
                      {ACTION_LABELS[log.action] || log.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {log.target_type ? (TARGET_TYPE_LABELS[log.target_type] || log.target_type) : '-'}
                  </TableCell>
                  <TableCell className="text-sm max-w-[200px] truncate">
                    {log.target_label || log.target_id || '-'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {log.ip_address || '-'}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedLog(log)}
                      className="h-8 w-8 p-0"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={page <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
              />
            </PaginationItem>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const start = Math.max(1, Math.min(page - 2, totalPages - 4));
              const pageNum = start + i;
              if (pageNum > totalPages) return null;
              return (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    onClick={() => setPage(pageNum)}
                    isActive={page === pageNum}
                    className="cursor-pointer"
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              );
            })}
            <PaginationItem>
              <PaginationNext
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className={page >= totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      {/* Detail Modal */}
      <ActivityDetailDialog log={selectedLog} onClose={() => setSelectedLog(null)} />
    </div>
  );
}

function ActivityDetailDialog({ log, onClose }: { log: ActivityLog | null; onClose: () => void }) {
  if (!log) return null;

  const details = log.details as ActivityLogDetails | null;
  const isCreate = log.action.startsWith('create_');
  const isDelete = log.action.startsWith('delete_');
  const isUpdate = !isCreate && !isDelete;
  const hasBefore = !!details?.before;
  const hasAfter = !!details?.after;
  const changedFields = details?.changed_fields || [];

  return (
    <Dialog open={!!log} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Badge variant={ACTION_VARIANTS[log.action] || 'secondary'}>
              {ACTION_LABELS[log.action] || log.action}
            </Badge>
            <span className="text-base font-normal text-muted-foreground">상세 정보</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">관리자:</span>{' '}
              <span className="font-medium">{log.admin_name}</span>
            </div>
            <div>
              <span className="text-muted-foreground">일시:</span>{' '}
              {format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss')}
            </div>
            {log.target_type && (
              <div>
                <span className="text-muted-foreground">대상 유형:</span>{' '}
                {TARGET_TYPE_LABELS[log.target_type] || log.target_type}
              </div>
            )}
            {(log.target_label || log.target_id) && (
              <div>
                <span className="text-muted-foreground">대상:</span>{' '}
                {log.target_label || log.target_id}
              </div>
            )}
          </div>

          {/* CREATE: show after data */}
          {isCreate && hasAfter && (
            <div>
              <h4 className="text-sm font-medium mb-2">생성 데이터</h4>
              <div className="rounded-md border bg-green-50 p-3">
                <DataTable data={details!.after!} />
              </div>
            </div>
          )}

          {/* UPDATE: show before/after comparison */}
          {isUpdate && (hasBefore || hasAfter) && (
            <div>
              <h4 className="text-sm font-medium mb-2">변경 내용</h4>
              {changedFields.length > 0 && (
                <p className="text-xs text-muted-foreground mb-2">
                  변경된 필드: {changedFields.join(', ')}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                {hasBefore && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">변경 전</p>
                    <div className="rounded-md border bg-red-50/50 p-3">
                      <DataTable data={details!.before!} highlight={changedFields} mode="before" />
                    </div>
                  </div>
                )}
                {hasAfter && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">변경 후</p>
                    <div className="rounded-md border bg-green-50/50 p-3">
                      <DataTable data={details!.after!} highlight={changedFields} mode="after" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* DELETE: show before snapshot */}
          {isDelete && hasBefore && (
            <div>
              <h4 className="text-sm font-medium mb-2">삭제된 데이터</h4>
              <div className="rounded-md border bg-gray-100 p-3 opacity-75">
                <DataTable data={details!.before!} />
              </div>
            </div>
          )}

          {/* Metadata */}
          {details?.metadata && Object.keys(details.metadata).length > 0 && (
            <div>
              <h4 className="text-sm font-medium mb-2">추가 정보</h4>
              <div className="rounded-md border bg-muted/50 p-3">
                <DataTable data={details.metadata} />
              </div>
            </div>
          )}

          {/* Meta info */}
          <div className="border-t pt-3 text-xs text-muted-foreground space-y-1">
            {log.ip_address && <div>IP: {log.ip_address}</div>}
            {log.user_agent && (
              <div className="truncate" title={log.user_agent}>
                User-Agent: {log.user_agent}
              </div>
            )}
            <div>시각: {format(new Date(log.created_at), 'yyyy-MM-dd HH:mm:ss.SSS')}</div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DataTable({
  data,
  highlight = [],
  mode,
}: {
  data: Record<string, unknown>;
  highlight?: string[];
  mode?: 'before' | 'after';
}) {
  return (
    <div className="space-y-1 text-sm">
      {Object.entries(data).map(([key, value]) => {
        const isChanged = highlight.includes(key);
        return (
          <div
            key={key}
            className={`flex gap-2 ${isChanged ? (mode === 'before' ? 'bg-red-100 -mx-1 px-1 rounded' : mode === 'after' ? 'bg-green-100 -mx-1 px-1 rounded' : '') : ''}`}
          >
            <span className="text-muted-foreground shrink-0 min-w-[100px]">{key}:</span>
            <span className="break-all">{formatValue(value)}</span>
          </div>
        );
      })}
    </div>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'boolean') return value ? '예' : '아니오';
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 0);
    } catch {
      return String(value);
    }
  }
  return String(value);
}
