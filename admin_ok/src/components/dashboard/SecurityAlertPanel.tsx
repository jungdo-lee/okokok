'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { API, SEVERITY_LABELS, SEVERITY_VARIANTS } from '@/constants';
import { usePermission } from '@/hooks/usePermission';
import type { SecurityAlert, AlertSeverity } from '@/types/dashboard';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { ShieldAlert, Check } from 'lucide-react';

const SEVERITY_BORDER_COLORS: Record<AlertSeverity, string> = {
  critical: 'border-l-red-600',
  high: 'border-l-red-400',
  medium: 'border-l-amber-400',
  low: 'border-l-slate-400',
};

export default function SecurityAlertPanel() {
  const { canManageSecurityAlerts } = usePermission();
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acknowledging, setAcknowledging] = useState<number | null>(null);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API.SECURITY_ALERTS}?acknowledged=false&limit=5`);
      const json = await res.json();
      if (json.success && json.data) {
        setAlerts(json.data.data || []);
      } else {
        setError(json.error || '데이터를 불러올 수 없습니다.');
      }
    } catch {
      setError('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canManageSecurityAlerts) {
      fetchAlerts();
    } else {
      setLoading(false);
    }
  }, [canManageSecurityAlerts, fetchAlerts]);

  const handleAcknowledge = async (id: number) => {
    setAcknowledging(id);
    try {
      const res = await fetch(`${API.SECURITY_ALERTS}/${id}/acknowledge`, {
        method: 'PUT',
      });
      const json = await res.json();
      if (json.success) {
        setAlerts((prev) => prev.filter((a) => a.id !== id));
      }
    } catch {
      // Silently fail, user can retry
    } finally {
      setAcknowledging(null);
    }
  };

  if (!canManageSecurityAlerts) {
    return null;
  }

  const unacknowledgedCount = alerts.length;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">보안 알림</CardTitle>
            {unacknowledgedCount > 0 && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-5">
                {unacknowledgedCount}
              </Badge>
            )}
          </div>
          <ShieldAlert className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 min-h-0">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-2 p-3 border rounded-lg">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-12" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-[200px] text-sm text-muted-foreground">
            {error}
          </div>
        ) : alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[200px] text-sm text-muted-foreground gap-2">
            <ShieldAlert className="h-8 w-8 text-muted-foreground/50" />
            <span>보안 알림이 없습니다</span>
          </div>
        ) : (
          <ScrollArea className="h-[350px] pr-2">
            <div className="space-y-3">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`border border-l-4 ${SEVERITY_BORDER_COLORS[alert.severity]} rounded-lg p-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge
                          variant={SEVERITY_VARIANTS[alert.severity] as 'destructive' | 'default' | 'secondary' | 'outline'}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {SEVERITY_LABELS[alert.severity] || alert.severity}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(alert.created_at), {
                            addSuffix: true,
                            locale: ko,
                          })}
                        </span>
                      </div>
                      <h4 className="text-sm font-medium leading-tight">{alert.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {alert.message}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 shrink-0"
                      onClick={() => handleAcknowledge(alert.id)}
                      disabled={acknowledging === alert.id}
                      title="확인 처리"
                    >
                      <Check className={`h-4 w-4 ${acknowledging === alert.id ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
