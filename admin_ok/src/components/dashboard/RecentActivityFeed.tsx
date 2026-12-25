'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { API, ACTION_LABELS, TARGET_TYPE_LABELS, ACTION_VARIANTS } from '@/constants';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { RefreshCw } from 'lucide-react';

interface RecentActivity {
  id: string;
  admin_name: string;
  action: string;
  target_type: string;
  target_id: string;
  target_label: string;
  created_at: string;
}

const FILTER_TABS = [
  { label: '전체', value: 'all' },
  { label: '컨텐츠', value: 'content' },
  { label: '메뉴', value: 'menu' },
  { label: '관리자', value: 'admin' },
  { label: '미디어', value: 'media_file' },
] as const;

function getActionDotColor(action: string): string {
  const variant = ACTION_VARIANTS[action];
  if (variant === 'destructive') return 'bg-red-500';
  if (variant === 'default') return 'bg-blue-500';
  return 'bg-amber-500';
}

export default function RecentActivityFeed() {
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchActivities = useCallback(async (targetType: string, cursor?: string) => {
    const isLoadMore = !!cursor;
    if (isLoadMore) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const params = new URLSearchParams();
      if (targetType !== 'all') {
        params.set('target_type', targetType);
      }
      if (cursor) {
        params.set('cursor', cursor);
      }
      const queryString = params.toString();
      const url = `${API.DASHBOARD.RECENT_ACTIVITY}${queryString ? `?${queryString}` : ''}`;

      const res = await fetch(url);
      const json = await res.json();

      if (json.success && json.data) {
        const newData = json.data.data as RecentActivity[];
        if (isLoadMore) {
          setActivities((prev) => [...prev, ...newData]);
        } else {
          setActivities(newData);
        }
        setNextCursor(json.data.next_cursor);
      } else {
        setError(json.error || '데이터를 불러올 수 없습니다.');
      }
    } catch {
      setError('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // Initial load and filter change
  useEffect(() => {
    fetchActivities(filter);
  }, [filter, fetchActivities]);

  // Auto-refresh every 30s
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      fetchActivities(filter);
    }, 30_000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [filter, fetchActivities]);

  const handleLoadMore = () => {
    if (nextCursor) {
      fetchActivities(filter, nextCursor);
    }
  };

  const handleFilterChange = (value: string) => {
    setFilter(value);
    setNextCursor(null);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">최근 활동</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => fetchActivities(filter)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="flex gap-1 mt-2">
          {FILTER_TABS.map((tab) => (
            <Button
              key={tab.value}
              variant={filter === tab.value ? 'default' : 'ghost'}
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => handleFilterChange(tab.value)}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-0">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-2 w-2 rounded-full mt-2 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-[200px] text-sm text-muted-foreground">
            {error}
          </div>
        ) : activities.length === 0 ? (
          <div className="flex items-center justify-center h-[200px] text-sm text-muted-foreground">
            활동 내역이 없습니다.
          </div>
        ) : (
          <ScrollArea className="h-[350px] pr-3">
            <div className="relative">
              {activities.map((activity, index) => (
                <div key={activity.id} className="flex gap-3 pb-4 last:pb-0">
                  {/* Timeline dot and line */}
                  <div className="flex flex-col items-center shrink-0">
                    <div className={`h-2.5 w-2.5 rounded-full mt-1.5 ${getActionDotColor(activity.action)}`} />
                    {index < activities.length - 1 && (
                      <div className="w-px flex-1 bg-border mt-1" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pb-1">
                    <div className="flex items-start gap-1.5 flex-wrap">
                      <span className="font-medium text-sm">{activity.admin_name}</span>
                      <Badge
                        variant={ACTION_VARIANTS[activity.action] || 'secondary'}
                        className="text-[10px] px-1.5 py-0"
                      >
                        {ACTION_LABELS[activity.action] || activity.action}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5 truncate">
                      <span className="text-xs">
                        [{TARGET_TYPE_LABELS[activity.target_type] || activity.target_type}]
                      </span>{' '}
                      {activity.target_label}
                    </p>
                    <p className="text-xs text-muted-foreground/70 mt-0.5">
                      {formatDistanceToNow(new Date(activity.created_at), {
                        addSuffix: true,
                        locale: ko,
                      })}
                    </p>
                  </div>
                </div>
              ))}

              {/* Load more */}
              {nextCursor && (
                <div className="pt-2 text-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? '불러오는 중...' : '더보기'}
                  </Button>
                </div>
              )}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
