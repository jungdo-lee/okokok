'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { SchedulerJobType } from '@/types/scheduler';

interface JobConfigFormProps {
  jobType: SchedulerJobType;
  config: Record<string, unknown>;
  onChange: (config: Record<string, unknown>) => void;
}

export default function JobConfigForm({ jobType, config, onChange }: JobConfigFormProps) {
  const update = (key: string, value: unknown) => {
    onChange({ ...config, [key]: value });
  };

  switch (jobType) {
    case 'CONTENT_PUBLISH':
      return (
        <p className="text-sm text-muted-foreground">
          이 작업은 추가 설정이 필요하지 않습니다. 예약된 컨텐츠를 자동으로 발행합니다.
        </p>
      );

    case 'MEDIA_CLEANUP':
    case 'AUDIT_LOG_CLEANUP':
    case 'REGISTRATION_CLEANUP':
    case 'EXECUTION_CLEANUP':
      return (
        <div className="space-y-3">
          <div>
            <Label>보관 기간 (일)</Label>
            <Input
              type="number"
              min={1}
              value={(config.retention_days as number) || 30}
              onChange={(e) => update('retention_days', parseInt(e.target.value, 10) || 30)}
            />
            <p className="text-xs text-muted-foreground mt-1">
              이 기간보다 오래된 데이터가 삭제됩니다.
            </p>
          </div>
        </div>
      );

    case 'VERSION_CLEANUP':
      return (
        <div className="space-y-3">
          <div>
            <Label>유지할 버전 수</Label>
            <Input
              type="number"
              min={1}
              value={(config.keep_versions as number) || 10}
              onChange={(e) => update('keep_versions', parseInt(e.target.value, 10) || 10)}
            />
            <p className="text-xs text-muted-foreground mt-1">
              각 컨텐츠에서 이 수를 초과하는 오래된 버전이 삭제됩니다.
            </p>
          </div>
        </div>
      );

    case 'HTTP_CALL':
      return (
        <div className="space-y-3">
          <div>
            <Label>URL *</Label>
            <Input
              type="url"
              value={(config.url as string) || ''}
              onChange={(e) => update('url', e.target.value)}
              placeholder="https://example.com/api/webhook"
            />
          </div>
          <div>
            <Label>HTTP 메서드</Label>
            <Select
              value={(config.method as string) || 'GET'}
              onValueChange={(v) => update('method', v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="GET">GET</SelectItem>
                <SelectItem value="POST">POST</SelectItem>
                <SelectItem value="PUT">PUT</SelectItem>
                <SelectItem value="DELETE">DELETE</SelectItem>
                <SelectItem value="PATCH">PATCH</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>헤더 (JSON)</Label>
            <Textarea
              value={typeof config.headers === 'object' ? JSON.stringify(config.headers, null, 2) : (config.headers as string) || ''}
              onChange={(e) => {
                try {
                  update('headers', JSON.parse(e.target.value));
                } catch {
                  update('headers', e.target.value);
                }
              }}
              placeholder='{"Authorization": "Bearer token"}'
              rows={3}
            />
          </div>
          <div>
            <Label>요청 본문</Label>
            <Textarea
              value={(config.body as string) || ''}
              onChange={(e) => update('body', e.target.value)}
              placeholder='{"key": "value"}'
              rows={3}
            />
          </div>
        </div>
      );

    default:
      return null;
  }
}
