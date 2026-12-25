'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { API } from '@/constants';
import type { ContentStats } from '@/types/dashboard';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';

interface ContentChartProps {
  period?: string;
}

const PERIOD_OPTIONS = [
  { label: '전체', value: 'all' },
  { label: '이번 주', value: 'week' },
  { label: '이번 달', value: 'month' },
] as const;

const STATUS_COLORS = {
  draft: '#94a3b8',
  published: '#3b82f6',
  archived: '#f97316',
} as const;

const STATUS_LABELS: Record<string, string> = {
  draft: '임시저장',
  published: '게시됨',
  archived: '보관됨',
};

export default function ContentChart({ period: _period }: ContentChartProps) {
  const [data, setData] = useState<ContentStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartPeriod, setChartPeriod] = useState('all');

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API.DASHBOARD.CONTENT_STATS}?period=${chartPeriod}`);
        const json = await res.json();
        if (!cancelled) {
          if (json.success && json.data) {
            setData(json.data);
          } else {
            setError(json.error || '데이터를 불러올 수 없습니다.');
          }
        }
      } catch {
        if (!cancelled) {
          setError('네트워크 오류가 발생했습니다.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, [chartPeriod]);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-base">컨텐츠 유형별 현황</CardTitle>
        <div className="flex gap-1">
          {PERIOD_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              variant={chartPeriod === opt.value ? 'default' : 'ghost'}
              size="sm"
              className="h-7 text-xs px-2"
              onClick={() => setChartPeriod(opt.value)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-[300px] w-full" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-[300px] text-sm text-muted-foreground">
            {error}
          </div>
        ) : data.length === 0 ? (
          <div className="flex items-center justify-center h-[300px] text-sm text-muted-foreground">
            컨텐츠 데이터가 없습니다.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="type_name"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  fontSize: '13px',
                }}
                formatter={(value: number | undefined, name: string | undefined) => [
                  `${value ?? 0}건`,
                  STATUS_LABELS[name ?? ''] || name || '',
                ]}
              />
              <Legend
                formatter={(value: string) => STATUS_LABELS[value] || value}
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Bar
                dataKey="draft"
                stackId="status"
                fill={STATUS_COLORS.draft}
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="published"
                stackId="status"
                fill={STATUS_COLORS.published}
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="archived"
                stackId="status"
                fill={STATUS_COLORS.archived}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
