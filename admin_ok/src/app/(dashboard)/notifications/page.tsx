'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Check, Trash2, CheckCheck } from 'lucide-react';
import { API, NOTIFICATION_EVENT_LABELS } from '@/constants';
import type { Notification } from '@/types/notification';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from '@/lib/date-utils';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<string>('all'); // all, unread, event_type
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async (pageNum: number, append = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(pageNum), limit: '20' });
      if (filter === 'unread') params.set('is_read', 'false');
      if (eventFilter && eventFilter !== 'all') params.set('event_type', eventFilter);

      const res = await fetch(`${API.NOTIFICATIONS.LIST}?${params}`);
      const json = await res.json();
      if (json.success) {
        if (append) {
          setNotifications(prev => [...prev, ...json.data.data]);
        } else {
          setNotifications(json.data.data);
        }
        setTotal(json.data.total);
      }
    } catch {} finally {
      setLoading(false);
    }
  }, [filter, eventFilter]);

  useEffect(() => {
    setPage(1);
    fetchNotifications(1);
  }, [fetchNotifications]);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchNotifications(nextPage, true);
  };

  const handleRead = async (id: number) => {
    await fetch(`${API.NOTIFICATIONS.LIST}/${id}/read`, { method: 'PATCH' });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const handleDelete = async (id: number) => {
    await fetch(`${API.NOTIFICATIONS.LIST}/${id}`, { method: 'DELETE' });
    setNotifications(prev => prev.filter(n => n.id !== id));
    setTotal(prev => prev - 1);
  };

  const handleReadAll = async () => {
    await fetch(API.NOTIFICATIONS.READ_ALL, { method: 'PATCH' });
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const eventTypes = Object.keys(NOTIFICATION_EVENT_LABELS);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bell className="h-6 w-6" />
          <h1 className="text-2xl font-bold">알림</h1>
          <Badge variant="secondary">{total}건</Badge>
        </div>
        <Button variant="outline" size="sm" onClick={handleReadAll}>
          <CheckCheck className="h-4 w-4 mr-1" />
          모두 읽음
        </Button>
      </div>

      <div className="flex gap-3">
        <Select value={filter} onValueChange={(v) => { setFilter(v); setEventFilter(''); }}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            <SelectItem value="unread">미읽음</SelectItem>
          </SelectContent>
        </Select>

        <Select value={eventFilter} onValueChange={setEventFilter}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="이벤트 유형" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 유형</SelectItem>
            {eventTypes.map(type => (
              <SelectItem key={type} value={type}>
                {NOTIFICATION_EVENT_LABELS[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {notifications.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">알림이 없습니다</div>
          ) : (
            <div className="divide-y">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    'flex items-start gap-4 px-4 py-3 hover:bg-gray-50 transition-colors',
                    !n.is_read && 'bg-blue-50/30'
                  )}
                >
                  <div className="flex-shrink-0 mt-1">
                    {!n.is_read ? (
                      <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                    ) : (
                      <div className="w-2.5 h-2.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => n.link && (window.location.href = n.link)}>
                    <p className="text-sm font-medium">{n.title}</p>
                    {n.body && <p className="text-sm text-muted-foreground mt-0.5">{n.body}</p>}
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {NOTIFICATION_EVENT_LABELS[n.event_type] || n.event_type}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{formatDistanceToNow(n.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {!n.is_read && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRead(n.id)} title="읽음 처리">
                        <Check className="h-4 w-4" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(n.id)} title="삭제">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {notifications.length < total && (
        <div className="text-center">
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            {loading ? '로딩 중...' : '더 보기'}
          </Button>
        </div>
      )}
    </div>
  );
}
