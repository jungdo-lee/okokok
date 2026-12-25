'use client';

import { useEffect, useState, useCallback } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { API, NOTIFICATION_EVENT_LABELS } from '@/constants';
import type { Notification } from '@/types/notification';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from '@/lib/date-utils';

export function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch(API.NOTIFICATIONS.UNREAD_COUNT);
      const json = await res.json();
      if (json.success) setUnreadCount(json.data.count);
    } catch {}
  }, []);

  const fetchRecent = useCallback(async () => {
    try {
      const res = await fetch(`${API.NOTIFICATIONS.LIST}?limit=10`);
      const json = await res.json();
      if (json.success) setNotifications(json.data.data);
    } catch {}
  }, []);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [fetchUnreadCount]);

  useEffect(() => {
    if (isOpen) fetchRecent();
  }, [isOpen, fetchRecent]);

  const handleReadAll = async () => {
    try {
      await fetch(API.NOTIFICATIONS.READ_ALL, { method: 'PATCH' });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch {}
  };

  const handleRead = async (id: number) => {
    try {
      await fetch(`${API.NOTIFICATIONS.LIST}/${id}/read`, { method: 'PATCH' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {}
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 text-[10px] flex items-center justify-center"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <span className="font-semibold text-sm">알림</span>
          {unreadCount > 0 && (
            <button
              onClick={handleReadAll}
              className="text-xs text-primary hover:underline"
            >
              모두 읽음
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">알림이 없습니다</div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={cn(
                  'flex gap-3 px-3 py-2.5 hover:bg-gray-50 cursor-pointer border-b last:border-b-0',
                  !notification.is_read && 'bg-blue-50/50'
                )}
                onClick={() => {
                  if (!notification.is_read) handleRead(notification.id);
                  if (notification.link) {
                    setIsOpen(false);
                    window.location.href = notification.link;
                  }
                }}
              >
                <div className="flex-shrink-0 mt-0.5">
                  {!notification.is_read && (
                    <div className="w-2 h-2 rounded-full bg-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{notification.title}</p>
                  {notification.body && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{notification.body}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    {NOTIFICATION_EVENT_LABELS[notification.event_type] || notification.event_type} · {formatDistanceToNow(notification.created_at)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="border-t px-3 py-2 text-center">
          <Link
            href="/notifications"
            className="text-xs text-primary hover:underline"
            onClick={() => setIsOpen(false)}
          >
            전체 알림 보기
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
