'use client';

import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { JOB_STATUS_LABELS, JOB_STATUS_VARIANTS } from '@/constants';
import type { SchedulerExecution } from '@/types/scheduler';

interface ExecutionDetailProps {
  execution: SchedulerExecution | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ExecutionDetail({ execution, open, onOpenChange }: ExecutionDetailProps) {
  if (!execution) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>실행 상세 #{execution.id}</SheetTitle>
        </SheetHeader>

        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">상태</p>
              <Badge variant={JOB_STATUS_VARIANTS[execution.status]}>
                {JOB_STATUS_LABELS[execution.status]}
              </Badge>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">트리거</p>
              <p className="text-sm font-medium">
                {execution.triggered_by === 'MANUAL' ? '수동 실행' : '스케줄러'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">시작 시각</p>
              <p className="text-sm font-medium">
                {new Date(execution.started_at).toLocaleString('ko-KR')}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">종료 시각</p>
              <p className="text-sm font-medium">
                {execution.finished_at
                  ? new Date(execution.finished_at).toLocaleString('ko-KR')
                  : '-'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">소요 시간</p>
              <p className="text-sm font-medium">
                {execution.duration_ms != null
                  ? execution.duration_ms < 1000
                    ? `${execution.duration_ms}ms`
                    : `${(execution.duration_ms / 1000).toFixed(1)}s`
                  : '-'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">재시도 횟수</p>
              <p className="text-sm font-medium">{execution.retry_count}</p>
            </div>
          </div>

          {execution.error_message && (
            <div>
              <p className="text-sm text-muted-foreground mb-1">오류 메시지</p>
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                <p className="text-sm text-red-700 whitespace-pre-wrap">{execution.error_message}</p>
              </div>
            </div>
          )}

          {execution.result && Object.keys(execution.result).length > 0 && (
            <div>
              <p className="text-sm text-muted-foreground mb-1">결과</p>
              <div className="bg-muted rounded-md p-3 overflow-x-auto">
                <pre className="text-xs">{JSON.stringify(execution.result, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
