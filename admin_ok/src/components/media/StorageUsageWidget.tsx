'use client';

import { useState, useEffect } from 'react';
import { API } from '@/constants';
import { StorageStats } from '@/types/media';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertCircle } from 'lucide-react';

const QUOTA_BYTES = 1024 * 1024 * 1024; // 1GB

const MIME_COLORS: Record<string, string> = {
  image: '#3b82f6',
  document: '#10b981',
  video: '#f59e0b',
  other: '#6b7280',
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function categorizeMime(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (
    mimeType.includes('pdf') ||
    mimeType.includes('word') ||
    mimeType.includes('document') ||
    mimeType.includes('sheet') ||
    mimeType.includes('text') ||
    mimeType.includes('presentation')
  )
    return 'document';
  return 'other';
}

const CATEGORY_LABELS: Record<string, string> = {
  image: '이미지',
  document: '문서',
  video: '동영상',
  other: '기타',
};

interface ChartEntry {
  name: string;
  value: number;
  color: string;
  count: number;
}

export default function StorageUsageWidget() {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(API.MEDIA.STORAGE_STATS);
        const data = await res.json();
        if (data.success && data.data) {
          setStats(data.data);
        }
      } catch {
        // silent
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-40 w-40 rounded-full mx-auto" />
        </CardContent>
      </Card>
    );
  }

  if (!stats) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">저장소 현황</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            데이터를 불러올 수 없습니다.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Aggregate by category
  const categoryMap = new Map<string, { size: number; count: number }>();
  for (const item of stats.by_mime_type) {
    const cat = categorizeMime(item.mime_type);
    const existing = categoryMap.get(cat) || { size: 0, count: 0 };
    categoryMap.set(cat, {
      size: existing.size + item.size,
      count: existing.count + item.count,
    });
  }

  const chartData: ChartEntry[] = Array.from(categoryMap.entries())
    .map(([key, val]) => ({
      name: CATEGORY_LABELS[key] || key,
      value: val.size,
      color: MIME_COLORS[key] || MIME_COLORS.other,
      count: val.count,
    }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);

  const usagePercent = (stats.total_size / QUOTA_BYTES) * 100;
  const isWarning = usagePercent >= 80;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">저장소 현황</CardTitle>
          {isWarning && (
            <Badge variant="destructive" className="text-xs gap-1">
              <AlertCircle className="h-3 w-3" />
              {usagePercent.toFixed(0)}% 사용
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center">
          {/* Donut chart */}
          <div className="relative w-44 h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.length > 0 ? chartData : [{ name: '빈 공간', value: 1, color: '#e5e7eb', count: 0 }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {(chartData.length > 0 ? chartData : [{ name: '빈 공간', value: 1, color: '#e5e7eb', count: 0 }]).map(
                    (entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    )
                  )}
                </Pie>
                <Tooltip
                  formatter={(value) => formatBytes(Number(value))}
                  contentStyle={{
                    fontSize: '12px',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-lg font-bold">{formatBytes(stats.total_size)}</span>
              <span className="text-[10px] text-muted-foreground">
                / {formatBytes(QUOTA_BYTES)}
              </span>
            </div>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-3 w-full">
            {chartData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-xs">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-muted-foreground">{entry.name}</span>
                <span className="ml-auto font-medium">{entry.count}개</span>
              </div>
            ))}
          </div>

          {/* File count */}
          <div className="mt-3 pt-3 border-t w-full text-center">
            <span className="text-sm text-muted-foreground">
              총 <span className="font-medium text-foreground">{stats.total_files}</span>개 파일
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
