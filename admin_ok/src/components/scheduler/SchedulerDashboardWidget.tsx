'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { API } from '@/constants';
import { Timer, AlertCircle } from 'lucide-react';

interface SchedulerWidgetData {
  active_jobs: number;
  failed_executions_today: number;
}

export default function SchedulerDashboardWidget() {
  const [data, setData] = useState<SchedulerWidgetData | null>(null);

  useEffect(() => {
    fetch(API.SCHEDULER.STATS)
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          setData({
            active_jobs: json.data.active_jobs,
            failed_executions_today: json.data.failed_executions_today,
          });
        }
      })
      .catch(console.error);
  }, []);

  if (!data) return null;

  return (
    <Card className="relative overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
            data.failed_executions_today > 0 ? 'bg-red-100' : 'bg-teal-100'
          }`}>
            {data.failed_executions_today > 0 ? (
              <AlertCircle className="h-4 w-4 text-red-600" />
            ) : (
              <Timer className="h-4 w-4 text-teal-600" />
            )}
          </div>
        </div>
        <div className="text-2xl font-bold tracking-tight">
          {data.failed_executions_today > 0
            ? data.failed_executions_today
            : data.active_jobs}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {data.failed_executions_today > 0 ? '실행 실패' : '활성 작업'}
        </p>
      </CardContent>
    </Card>
  );
}
