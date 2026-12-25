'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { API } from '@/constants';
import { BarChart3, Table as TableIcon } from 'lucide-react';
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

interface AdminRankingData {
  admin_id: string;
  admin_name: string;
  create_count: number;
  update_count: number;
  delete_count: number;
  total_count: number;
}

interface AdminRankingChartProps {
  period: string;
}

const ACTION_COLORS = {
  create_count: '#3b82f6',
  update_count: '#f59e0b',
  delete_count: '#ef4444',
} as const;

const ACTION_LABELS: Record<string, string> = {
  create_count: '생성',
  update_count: '수정',
  delete_count: '삭제',
};

type ViewMode = 'chart' | 'table';

export default function AdminRankingChart({ period }: AdminRankingChartProps) {
  const [data, setData] = useState<AdminRankingData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('chart');

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API.DASHBOARD.ADMIN_RANKING}?period=${period}`);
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
  }, [period]);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">관리자 활동 순위</CardTitle>
          <div className="flex gap-1">
            <Button
              variant={viewMode === 'chart' ? 'default' : 'ghost'}
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => setViewMode('chart')}
            >
              <BarChart3 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={viewMode === 'table' ? 'default' : 'ghost'}
              size="sm"
              className="h-7 w-7 p-0"
              onClick={() => setViewMode('table')}
            >
              <TableIcon className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-[300px] w-full" />
        ) : error ? (
          <div className="flex items-center justify-center h-[300px] text-sm text-muted-foreground">
            {error}
          </div>
        ) : data.length === 0 ? (
          <div className="flex items-center justify-center h-[300px] text-sm text-muted-foreground">
            활동 데이터가 없습니다.
          </div>
        ) : viewMode === 'chart' ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <YAxis
                type="category"
                dataKey="admin_name"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={80}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  fontSize: '13px',
                }}
                formatter={(value: number | undefined, name: string | undefined) => [
                  `${value ?? 0}건`,
                  ACTION_LABELS[name ?? ''] || name || '',
                ]}
              />
              <Legend
                formatter={(value: string) => ACTION_LABELS[value] || value}
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Bar dataKey="create_count" stackId="actions" fill={ACTION_COLORS.create_count} />
              <Bar dataKey="update_count" stackId="actions" fill={ACTION_COLORS.update_count} />
              <Bar dataKey="delete_count" stackId="actions" fill={ACTION_COLORS.delete_count} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="overflow-auto max-h-[300px]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b">
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">순위</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">이름</th>
                  <th className="text-right py-2 px-2 font-medium text-muted-foreground">생성</th>
                  <th className="text-right py-2 px-2 font-medium text-muted-foreground">수정</th>
                  <th className="text-right py-2 px-2 font-medium text-muted-foreground">삭제</th>
                  <th className="text-right py-2 px-2 font-medium text-muted-foreground">합계</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item, index) => (
                  <tr key={item.admin_id} className="border-b last:border-0 hover:bg-muted/50">
                    <td className="py-2 px-2">
                      <span className={`inline-flex items-center justify-center h-5 w-5 rounded-full text-[10px] font-bold ${
                        index === 0 ? 'bg-yellow-100 text-yellow-700' :
                        index === 1 ? 'bg-slate-100 text-slate-700' :
                        index === 2 ? 'bg-orange-100 text-orange-700' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {index + 1}
                      </span>
                    </td>
                    <td className="py-2 px-2 font-medium">{item.admin_name}</td>
                    <td className="py-2 px-2 text-right text-blue-600">{item.create_count}</td>
                    <td className="py-2 px-2 text-right text-amber-600">{item.update_count}</td>
                    <td className="py-2 px-2 text-right text-red-600">{item.delete_count}</td>
                    <td className="py-2 px-2 text-right font-semibold">{item.total_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
