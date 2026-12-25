'use client';

import { useState, useEffect } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import ScheduleCalendar from '@/components/scheduling/ScheduleCalendar';
import { API, SCHEDULE_STATUS_LABELS, SCHEDULE_STATUS_VARIANTS } from '@/constants';
import type { ContentSchedule } from '@/types/content';

interface ScheduleListResponse {
  data: ContentSchedule[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<ContentSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  useEffect(() => {
    loadSchedules();
  }, [page, statusFilter]);

  const loadSchedules = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });
      if (statusFilter) {
        params.append('status', statusFilter);
      }

      const res = await fetch(`${API.SCHEDULES}?${params}`);
      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          const data = result.data as ScheduleListResponse;
          setSchedules(data.data);
          setTotalPages(data.total_pages);
        }
      }
    } catch (err) {
      console.error('Failed to load schedules:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSchedule = async (contentId: string) => {
    if (!confirm('예약을 취소하시겠습니까?')) return;

    try {
      const res = await fetch(`${API.CONTENTS}/${contentId}/schedule`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const result = await res.json();
        if (result.success) {
          alert('예약이 취소되었습니다.');
          loadSchedules();
        } else {
          alert(result.error || '예약 취소 실패');
        }
      }
    } catch (err) {
      console.error('Failed to cancel schedule:', err);
      alert('예약 취소 중 오류가 발생했습니다.');
    }
  };

  const getContentTitle = (schedule: ContentSchedule): string => {
    if (!schedule.content?.data) return 'Untitled';
    const data = schedule.content.data;
    return (data.title as string) || (data.name as string) || 'Untitled';
  };

  const getScheduleTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      PUBLISH: '발행',
      UNPUBLISH: '보관',
      BOTH: '양방향',
    };
    return labels[type] || type;
  };

  const getScheduleTypeVariant = (type: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      PUBLISH: 'default',
      UNPUBLISH: 'destructive',
      BOTH: 'secondary',
    };
    return variants[type] || 'outline';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">예약 관리</h1>
        <p className="text-muted-foreground mt-2">컨텐츠 발행 및 보관 예약을 관리합니다.</p>
      </div>

      <Tabs defaultValue="list" className="w-full">
        <TabsList>
          <TabsTrigger value="list">목록</TabsTrigger>
          <TabsTrigger value="calendar">캘린더</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4">
            <Select value={statusFilter || 'all'} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="상태 필터" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="PENDING">대기</SelectItem>
                <SelectItem value="EXECUTED">실행됨</SelectItem>
                <SelectItem value="CANCELLED">취소됨</SelectItem>
                <SelectItem value="FAILED">실패</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>컨텐츠</TableHead>
                      <TableHead>예약 유형</TableHead>
                      <TableHead>예약 시각</TableHead>
                      <TableHead>상태</TableHead>
                      <TableHead>등록자</TableHead>
                      <TableHead>액션</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {schedules.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground">
                          예약이 없습니다.
                        </TableCell>
                      </TableRow>
                    ) : (
                      schedules.map((schedule) => (
                        <TableRow key={schedule.id}>
                          <TableCell>
                            <a
                              href={`/contents/${schedule.content_id}`}
                              className="text-blue-600 hover:underline"
                            >
                              {getContentTitle(schedule)}
                            </a>
                          </TableCell>
                          <TableCell>
                            <Badge variant={getScheduleTypeVariant(schedule.schedule_type)}>
                              {getScheduleTypeLabel(schedule.schedule_type)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(schedule.scheduled_at).toLocaleString('ko-KR')}
                          </TableCell>
                          <TableCell>
                            <Badge variant={SCHEDULE_STATUS_VARIANTS[schedule.status]}>
                              {SCHEDULE_STATUS_LABELS[schedule.status]}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {schedule.creator?.name || '-'}
                          </TableCell>
                          <TableCell>
                            {schedule.status === 'PENDING' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleCancelSchedule(schedule.content_id)}
                              >
                                취소
                              </Button>
                            )}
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
            </>
          )}
        </TabsContent>

        <TabsContent value="calendar">
          <ScheduleCalendar month={currentMonth} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
