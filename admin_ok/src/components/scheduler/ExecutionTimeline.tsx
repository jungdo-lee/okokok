'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { JOB_STATUS_LABELS, JOB_STATUS_VARIANTS } from '@/constants';
import ExecutionDetail from './ExecutionDetail';
import type { SchedulerExecution } from '@/types/scheduler';

interface ExecutionTimelineProps {
  executions: SchedulerExecution[];
}

export default function ExecutionTimeline({ executions }: ExecutionTimelineProps) {
  const [selected, setSelected] = useState<SchedulerExecution | null>(null);

  if (!executions.length) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        실행 이력이 없습니다.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-0">
        {executions.map((exec, i) => (
          <div
            key={exec.id}
            className="flex items-start gap-3 cursor-pointer hover:bg-muted/50 rounded-lg p-2 -mx-2 transition-colors"
            onClick={() => setSelected(exec)}
          >
            {/* Timeline line */}
            <div className="flex flex-col items-center">
              <div className={`h-3 w-3 rounded-full shrink-0 mt-1 ${
                exec.status === 'SUCCESS' ? 'bg-green-500' :
                exec.status === 'FAILED' || exec.status === 'TIMEOUT' ? 'bg-red-500' :
                exec.status === 'RUNNING' ? 'bg-blue-500' :
                'bg-gray-400'
              }`} />
              {i < executions.length - 1 && (
                <div className="w-px h-full min-h-[24px] bg-border" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={JOB_STATUS_VARIANTS[exec.status]} className="text-xs">
                  {JOB_STATUS_LABELS[exec.status]}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {new Date(exec.started_at).toLocaleString('ko-KR')}
                </span>
                {exec.triggered_by === 'MANUAL' && (
                  <Badge variant="outline" className="text-xs">수동</Badge>
                )}
              </div>
              {exec.duration_ms != null && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  소요: {exec.duration_ms < 1000 ? `${exec.duration_ms}ms` : `${(exec.duration_ms / 1000).toFixed(1)}s`}
                </p>
              )}
              {exec.error_message && (
                <p className="text-xs text-red-600 mt-0.5 truncate">
                  {exec.error_message}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <ExecutionDetail
        execution={selected}
        open={!!selected}
        onOpenChange={(open) => { if (!open) setSelected(null); }}
      />
    </>
  );
}
