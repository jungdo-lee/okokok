'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import CronInput from '@/components/scheduler/CronInput';
import JobConfigForm from '@/components/scheduler/JobConfigForm';
import { API, JOB_TYPE_LABELS } from '@/constants';
import { ArrowLeft, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { SchedulerJob, SchedulerJobType } from '@/types/scheduler';

export default function EditSchedulerJobPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [jobType, setJobType] = useState<SchedulerJobType>('CONTENT_PUBLISH');
  const [cronExpression, setCronExpression] = useState('');
  const [config, setConfig] = useState<Record<string, unknown>>({});
  const [timeoutSeconds, setTimeoutSeconds] = useState(300);
  const [maxRetries, setMaxRetries] = useState(3);
  const [retryDelaySeconds, setRetryDelaySeconds] = useState(60);

  useEffect(() => {
    fetch(`${API.SCHEDULER.JOBS}/${id}`)
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          const job: SchedulerJob = json.data;
          setName(job.name);
          setDescription(job.description || '');
          setJobType(job.job_type);
          setCronExpression(job.cron_expression);
          setConfig(job.config || {});
          setTimeoutSeconds(job.timeout_seconds);
          setMaxRetries(job.max_retries);
          setRetryDelaySeconds(job.retry_delay_seconds);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) { setError('작업 이름을 입력해주세요.'); return; }
    if (!cronExpression) { setError('크론 표현식을 입력해주세요.'); return; }

    setSaving(true);
    try {
      const res = await fetch(`${API.SCHEDULER.JOBS}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          cron_expression: cronExpression,
          description: description.trim() || null,
          config,
          timeout_seconds: timeoutSeconds,
          max_retries: maxRetries,
          retry_delay_seconds: retryDelaySeconds,
        }),
      });
      const json = await res.json();
      if (json.success) {
        router.push(`/scheduler/${id}`);
      } else {
        setError(json.error || '저장 실패');
      }
    } catch {
      setError('저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-3xl">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">작업 수정</h1>
          <p className="text-muted-foreground mt-1">{name}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-md text-sm">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>기본 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>작업 이름 *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label>설명</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </div>
            <div>
              <Label>작업 유형</Label>
              <div className="mt-1">
                <Badge variant="outline">{JOB_TYPE_LABELS[jobType] || jobType}</Badge>
                <p className="text-xs text-muted-foreground mt-1">작업 유형은 변경할 수 없습니다.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>작업 설정</CardTitle>
          </CardHeader>
          <CardContent>
            <JobConfigForm jobType={jobType} config={config} onChange={setConfig} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>실행 주기 *</CardTitle>
          </CardHeader>
          <CardContent>
            <CronInput value={cronExpression} onChange={setCronExpression} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>고급 설정</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>타임아웃 (초)</Label>
                <Input
                  type="number"
                  min={10}
                  value={timeoutSeconds}
                  onChange={(e) => setTimeoutSeconds(parseInt(e.target.value, 10) || 300)}
                />
              </div>
              <div>
                <Label>최대 재시도</Label>
                <Input
                  type="number"
                  min={0}
                  max={10}
                  value={maxRetries}
                  onChange={(e) => setMaxRetries(parseInt(e.target.value, 10) || 0)}
                />
              </div>
              <div>
                <Label>재시도 간격 (초)</Label>
                <Input
                  type="number"
                  min={5}
                  value={retryDelaySeconds}
                  onChange={(e) => setRetryDelaySeconds(parseInt(e.target.value, 10) || 60)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Separator />

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            취소
          </Button>
          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? '저장 중...' : '저장'}
          </Button>
        </div>
      </form>
    </div>
  );
}
