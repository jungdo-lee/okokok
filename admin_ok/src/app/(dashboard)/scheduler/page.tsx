'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import JobStatusToggle from '@/components/scheduler/JobStatusToggle';
import ExecutionDetail from '@/components/scheduler/ExecutionDetail';
import { API, JOB_STATUS_LABELS, JOB_STATUS_VARIANTS, JOB_TYPE_LABELS } from '@/constants';
import { Plus, Play, Pencil, Trash2, Search, Timer, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import type { SchedulerJob, SchedulerExecution, SchedulerStats } from '@/types/scheduler';

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export default function SchedulerPage() {
  // Jobs tab state
  const [jobs, setJobs] = useState<SchedulerJob[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobPage, setJobPage] = useState(1);
  const [jobTotalPages, setJobTotalPages] = useState(1);
  const [jobSearch, setJobSearch] = useState('');
  const [jobActiveFilter, setJobActiveFilter] = useState<string>('');
  const [jobTypeFilter, setJobTypeFilter] = useState<string>('');
  const [deleteTarget, setDeleteTarget] = useState<SchedulerJob | null>(null);
  const [executing, setExecuting] = useState<string | null>(null);

  // Executions tab state
  const [executions, setExecutions] = useState<SchedulerExecution[]>([]);
  const [execLoading, setExecLoading] = useState(true);
  const [execPage, setExecPage] = useState(1);
  const [execTotalPages, setExecTotalPages] = useState(1);
  const [execStatusFilter, setExecStatusFilter] = useState<string>('');
  const [selectedExec, setSelectedExec] = useState<SchedulerExecution | null>(null);

  // Dashboard tab state
  const [stats, setStats] = useState<SchedulerStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const params = new URLSearchParams({ page: String(jobPage), limit: '20' });
      if (jobSearch) params.set('search', jobSearch);
      if (jobActiveFilter) params.set('is_active', jobActiveFilter);
      if (jobTypeFilter) params.set('job_type', jobTypeFilter);

      const res = await fetch(`${API.SCHEDULER.JOBS}?${params}`);
      const json = await res.json();
      if (json.success) {
        const data = json.data as PaginatedResponse<SchedulerJob>;
        setJobs(data.data);
        setJobTotalPages(data.total_pages);
      }
    } catch (err) {
      console.error('Failed to load jobs:', err);
    } finally {
      setJobsLoading(false);
    }
  }, [jobPage, jobSearch, jobActiveFilter, jobTypeFilter]);

  const loadExecutions = useCallback(async () => {
    setExecLoading(true);
    try {
      const params = new URLSearchParams({ page: String(execPage), limit: '20' });
      if (execStatusFilter) params.set('status', execStatusFilter);

      const res = await fetch(`${API.SCHEDULER.EXECUTIONS}?${params}`);
      const json = await res.json();
      if (json.success) {
        const data = json.data as PaginatedResponse<SchedulerExecution>;
        setExecutions(data.data);
        setExecTotalPages(data.total_pages);
      }
    } catch (err) {
      console.error('Failed to load executions:', err);
    } finally {
      setExecLoading(false);
    }
  }, [execPage, execStatusFilter]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch(API.SCHEDULER.STATS);
      const json = await res.json();
      if (json.success) {
        setStats(json.data);
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => { loadJobs(); }, [loadJobs]);
  useEffect(() => { loadExecutions(); }, [loadExecutions]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API.SCHEDULER.JOBS}/${deleteTarget.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        loadJobs();
      } else {
        alert(json.error || '삭제 실패');
      }
    } catch {
      alert('삭제 중 오류가 발생했습니다.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleExecute = async (job: SchedulerJob) => {
    if (!confirm(`'${job.name}' 작업을 수동 실행하시겠습니까?`)) return;
    setExecuting(job.id);
    try {
      const res = await fetch(`${API.SCHEDULER.JOBS}/${job.id}/execute`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        alert('작업이 실행되었습니다.');
        loadJobs();
        loadExecutions();
        loadStats();
      } else {
        alert(json.error || '실행 실패');
      }
    } catch {
      alert('실행 중 오류가 발생했습니다.');
    } finally {
      setExecuting(null);
    }
  };

  const renderPagination = (page: number, totalPages: number, setPage: (p: number) => void) => {
    if (totalPages <= 1) return null;
    return (
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              onClick={() => setPage(Math.max(1, page - 1))}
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
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              className={page >= totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">작업 스케줄러</h1>
          <p className="text-muted-foreground mt-2">반복 작업을 설정하고 실행 이력을 관리합니다.</p>
        </div>
        <Link href="/scheduler/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            새 작업 등록
          </Button>
        </Link>
      </div>

      <Tabs defaultValue="jobs" className="w-full">
        <TabsList>
          <TabsTrigger value="jobs">작업 목록</TabsTrigger>
          <TabsTrigger value="executions">실행 이력</TabsTrigger>
          <TabsTrigger value="dashboard">대시보드</TabsTrigger>
        </TabsList>

        {/* Jobs Tab */}
        <TabsContent value="jobs" className="space-y-4">
          <div className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="작업 검색..."
                value={jobSearch}
                onChange={(e) => { setJobSearch(e.target.value); setJobPage(1); }}
                className="pl-10"
              />
            </div>
            <Select value={jobActiveFilter || 'all'} onValueChange={(v) => { setJobActiveFilter(v === 'all' ? '' : v); setJobPage(1); }}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="상태" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="true">활성</SelectItem>
                <SelectItem value="false">비활성</SelectItem>
              </SelectContent>
            </Select>
            <Select value={jobTypeFilter || 'all'} onValueChange={(v) => { setJobTypeFilter(v === 'all' ? '' : v); setJobPage(1); }}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="작업 유형" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체 유형</SelectItem>
                {Object.entries(JOB_TYPE_LABELS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {jobsLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : (
            <>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>이름</TableHead>
                      <TableHead>유형</TableHead>
                      <TableHead>크론</TableHead>
                      <TableHead>상태</TableHead>
                      <TableHead>마지막 실행</TableHead>
                      <TableHead>다음 실행</TableHead>
                      <TableHead>액션</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {jobs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground">
                          등록된 작업이 없습니다.
                        </TableCell>
                      </TableRow>
                    ) : (
                      jobs.map((job) => (
                        <TableRow key={job.id}>
                          <TableCell>
                            <Link href={`/scheduler/${job.id}`} className="text-blue-600 hover:underline font-medium">
                              {job.name}
                            </Link>
                            {job.description && (
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">{job.description}</p>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{JOB_TYPE_LABELS[job.job_type] || job.job_type}</Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{job.cron_expression}</TableCell>
                          <TableCell>
                            <JobStatusToggle
                              jobId={job.id}
                              jobName={job.name}
                              isActive={job.is_active}
                              onToggled={loadJobs}
                            />
                          </TableCell>
                          <TableCell className="text-sm">
                            {job.last_run_at
                              ? new Date(job.last_run_at).toLocaleString('ko-KR')
                              : '-'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {job.next_run_at
                              ? new Date(job.next_run_at).toLocaleString('ko-KR')
                              : '-'}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleExecute(job)}
                                disabled={executing === job.id}
                                title="수동 실행"
                              >
                                <Play className="h-4 w-4" />
                              </Button>
                              <Link href={`/scheduler/${job.id}/edit`}>
                                <Button variant="ghost" size="sm" title="편집">
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              </Link>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeleteTarget(job)}
                                title="삭제"
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              {renderPagination(jobPage, jobTotalPages, setJobPage)}
            </>
          )}
        </TabsContent>

        {/* Executions Tab */}
        <TabsContent value="executions" className="space-y-4">
          <div className="flex gap-3">
            <Select value={execStatusFilter || 'all'} onValueChange={(v) => { setExecStatusFilter(v === 'all' ? '' : v); setExecPage(1); }}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="상태 필터" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                {Object.entries(JOB_STATUS_LABELS).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {execLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : (
            <>
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>작업</TableHead>
                      <TableHead>상태</TableHead>
                      <TableHead>시작</TableHead>
                      <TableHead>소요 시간</TableHead>
                      <TableHead>트리거</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {executions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground">
                          실행 이력이 없습니다.
                        </TableCell>
                      </TableRow>
                    ) : (
                      executions.map((exec) => (
                        <TableRow
                          key={exec.id}
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => setSelectedExec(exec)}
                        >
                          <TableCell className="text-muted-foreground">{exec.id}</TableCell>
                          <TableCell>{exec.job?.name || exec.job_id}</TableCell>
                          <TableCell>
                            <Badge variant={JOB_STATUS_VARIANTS[exec.status]}>
                              {JOB_STATUS_LABELS[exec.status]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            {new Date(exec.started_at).toLocaleString('ko-KR')}
                          </TableCell>
                          <TableCell className="text-sm">
                            {exec.duration_ms != null
                              ? exec.duration_ms < 1000
                                ? `${exec.duration_ms}ms`
                                : `${(exec.duration_ms / 1000).toFixed(1)}s`
                              : '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {exec.triggered_by === 'MANUAL' ? '수동' : '자동'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
              {renderPagination(execPage, execTotalPages, setExecPage)}
            </>
          )}
        </TabsContent>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          {statsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
            </div>
          ) : stats ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 mb-2">
                      <Timer className="h-4 w-4 text-teal-600" />
                    </div>
                    <div className="text-2xl font-bold">{stats.active_jobs}</div>
                    <p className="text-xs text-muted-foreground">활성 작업 / {stats.total_jobs} 전체</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 mb-2">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="text-2xl font-bold">{stats.total_executions_today}</div>
                    <p className="text-xs text-muted-foreground">오늘 실행</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stats.failed_executions_today > 0 ? 'bg-red-100' : 'bg-green-100'} mb-2`}>
                      <AlertCircle className={`h-4 w-4 ${stats.failed_executions_today > 0 ? 'text-red-600' : 'text-green-600'}`} />
                    </div>
                    <div className="text-2xl font-bold">{stats.failed_executions_today}</div>
                    <p className="text-xs text-muted-foreground">오늘 실패</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 mb-2">
                      <Clock className="h-4 w-4 text-purple-600" />
                    </div>
                    <div className="text-2xl font-bold">
                      {stats.avg_duration_ms < 1000
                        ? `${stats.avg_duration_ms}ms`
                        : `${(stats.avg_duration_ms / 1000).toFixed(1)}s`}
                    </div>
                    <p className="text-xs text-muted-foreground">평균 소요 시간</p>
                  </CardContent>
                </Card>
              </div>

              {stats.recent_failures.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">최근 실패</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {stats.recent_failures.map((f) => (
                        <div key={f.id} className="flex items-center justify-between border-b pb-2 last:border-0">
                          <div>
                            <p className="text-sm font-medium">{f.job?.name || f.job_id}</p>
                            <p className="text-xs text-red-600 truncate max-w-[400px]">{f.error_message}</p>
                          </div>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {new Date(f.started_at).toLocaleString('ko-KR')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <p className="text-center text-muted-foreground">통계를 불러올 수 없습니다.</p>
          )}
        </TabsContent>
      </Tabs>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>작업을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              &apos;{deleteTarget?.name}&apos; 작업과 관련된 모든 실행 이력이 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Execution detail sheet */}
      <ExecutionDetail
        execution={selectedExec}
        open={!!selectedExec}
        onOpenChange={(open) => { if (!open) setSelectedExec(null); }}
      />
    </div>
  );
}
