'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
import ExecutionTimeline from '@/components/scheduler/ExecutionTimeline';
import { API, JOB_TYPE_LABELS } from '@/constants';
import { ArrowLeft, Play, Pencil, Trash2 } from 'lucide-react';
import { describeCron } from '@/lib/scheduler/cron-utils';
import type { SchedulerJob, SchedulerExecution } from '@/types/scheduler';

interface JobDetailData extends SchedulerJob {
  recent_executions: SchedulerExecution[];
}

export default function SchedulerJobDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [job, setJob] = useState<JobDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const loadJob = async () => {
    try {
      const res = await fetch(`${API.SCHEDULER.JOBS}/${id}`);
      const json = await res.json();
      if (json.success) {
        setJob(json.data);
      }
    } catch (err) {
      console.error('Failed to load job:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadJob(); }, [id]);

  const handleExecute = async () => {
    if (!confirm('수동 실행하시겠습니까?')) return;
    setExecuting(true);
    try {
      const res = await fetch(`${API.SCHEDULER.JOBS}/${id}/execute`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        alert('실행 완료');
        loadJob();
      } else {
        alert(json.error || '실행 실패');
      }
    } catch {
      alert('실행 중 오류가 발생했습니다.');
    } finally {
      setExecuting(false);
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`${API.SCHEDULER.JOBS}/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        router.push('/scheduler');
      } else {
        alert(json.error || '삭제 실패');
      }
    } catch {
      alert('삭제 중 오류가 발생했습니다.');
    } finally {
      setShowDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">작업을 찾을 수 없습니다.</p>
        <Link href="/scheduler">
          <Button variant="outline" className="mt-4">목록으로 돌아가기</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => router.push('/scheduler')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{job.name}</h1>
            {job.description && (
              <p className="text-muted-foreground mt-1">{job.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExecute} disabled={executing}>
            <Play className="h-4 w-4 mr-2" />
            {executing ? '실행 중...' : '수동 실행'}
          </Button>
          <Link href={`/scheduler/${id}/edit`}>
            <Button variant="outline">
              <Pencil className="h-4 w-4 mr-2" />
              편집
            </Button>
          </Link>
          <Button variant="outline" onClick={() => setShowDelete(true)}>
            <Trash2 className="h-4 w-4 mr-2 text-red-500" />
            삭제
          </Button>
        </div>
      </div>

      {/* Job info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>작업 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">유형</span>
              <Badge variant="outline">{JOB_TYPE_LABELS[job.job_type] || job.job_type}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">크론</span>
              <span className="text-sm font-mono">{job.cron_expression}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">주기 설명</span>
              <span className="text-sm">{describeCron(job.cron_expression)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">상태</span>
              <JobStatusToggle
                jobId={job.id}
                jobName={job.name}
                isActive={job.is_active}
                onToggled={loadJob}
              />
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">타임아웃</span>
              <span className="text-sm">{job.timeout_seconds}초</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">재시도</span>
              <span className="text-sm">{job.max_retries}회 ({job.retry_delay_seconds}초 간격)</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>실행 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">마지막 실행</span>
              <span className="text-sm">
                {job.last_run_at ? new Date(job.last_run_at).toLocaleString('ko-KR') : '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">다음 실행</span>
              <span className="text-sm">
                {job.next_run_at ? new Date(job.next_run_at).toLocaleString('ko-KR') : '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">등록자</span>
              <span className="text-sm">{job.creator?.name || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">등록일</span>
              <span className="text-sm">{new Date(job.created_at).toLocaleString('ko-KR')}</span>
            </div>
            {Object.keys(job.config).length > 0 && (
              <div>
                <span className="text-sm text-muted-foreground">설정</span>
                <div className="bg-muted rounded-md p-2 mt-1">
                  <pre className="text-xs">{JSON.stringify(job.config, null, 2)}</pre>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent executions */}
      <Card>
        <CardHeader>
          <CardTitle>최근 실행 이력</CardTitle>
        </CardHeader>
        <CardContent>
          <ExecutionTimeline executions={job.recent_executions} />
        </CardContent>
      </Card>

      {/* Delete dialog */}
      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>작업을 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              &apos;{job.name}&apos; 작업과 모든 실행 이력이 삭제됩니다.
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
    </div>
  );
}
