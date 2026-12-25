'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import CronInput from '@/components/scheduler/CronInput';
import JobTypeSelector from '@/components/scheduler/JobTypeSelector';
import JobConfigForm from '@/components/scheduler/JobConfigForm';
import { API } from '@/constants';
import { ArrowLeft, Save } from 'lucide-react';
import type { SchedulerJobType, JobTypeMetadata } from '@/types/scheduler';

export default function NewSchedulerJobPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [jobType, setJobType] = useState<SchedulerJobType | ''>('');
  const [cronExpression, setCronExpression] = useState('');
  const [config, setConfig] = useState<Record<string, unknown>>({});
  const [isActive, setIsActive] = useState(true);
  const [timeoutSeconds, setTimeoutSeconds] = useState(300);
  const [maxRetries, setMaxRetries] = useState(3);
  const [retryDelaySeconds, setRetryDelaySeconds] = useState(60);

  const handleJobTypeChange = (type: SchedulerJobType, metadata: JobTypeMetadata) => {
    setJobType(type);
    // Set default config values from schema
    const defaults: Record<string, unknown> = {};
    for (const [key, schema] of Object.entries(metadata.config_schema)) {
      if (schema.default !== undefined) {
        defaults[key] = schema.default;
      }
    }
    setConfig(defaults);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) { setError('작업 이름을 입력해주세요.'); return; }
    if (!jobType) { setError('작업 유형을 선택해주세요.'); return; }
    if (!cronExpression) { setError('크론 표현식을 입력해주세요.'); return; }

    setSaving(true);
    try {
      const res = await fetch(API.SCHEDULER.JOBS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          job_type: jobType,
          cron_expression: cronExpression,
          description: description.trim() || undefined,
          config,
          is_active: isActive,
          timeout_seconds: timeoutSeconds,
          max_retries: maxRetries,
          retry_delay_seconds: retryDelaySeconds,
        }),
      });
      const json = await res.json();
      if (json.success) {
        router.push(`/scheduler/${json.data.id}`);
      } else {
        setError(json.error || '저장 실패');
      }
    } catch {
      setError('저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">새 작업 등록</h1>
          <p className="text-muted-foreground mt-1">반복 실행할 작업을 설정합니다.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-md text-sm">
            {error}
          </div>
        )}

        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>기본 정보</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>작업 이름 *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 미디어 정리 작업"
              />
            </div>
            <div>
              <Label>설명</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="작업에 대한 설명을 입력하세요."
                rows={2}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Label>활성화</Label>
            </div>
          </CardContent>
        </Card>

        {/* Job Type */}
        <Card>
          <CardHeader>
            <CardTitle>작업 유형 *</CardTitle>
          </CardHeader>
          <CardContent>
            <JobTypeSelector value={jobType} onChange={handleJobTypeChange} />
          </CardContent>
        </Card>

        {/* Config */}
        {jobType && (
          <Card>
            <CardHeader>
              <CardTitle>작업 설정</CardTitle>
            </CardHeader>
            <CardContent>
              <JobConfigForm jobType={jobType} config={config} onChange={setConfig} />
            </CardContent>
          </Card>
        )}

        {/* Schedule */}
        <Card>
          <CardHeader>
            <CardTitle>실행 주기 *</CardTitle>
          </CardHeader>
          <CardContent>
            <CronInput value={cronExpression} onChange={setCronExpression} />
          </CardContent>
        </Card>

        {/* Advanced */}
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
