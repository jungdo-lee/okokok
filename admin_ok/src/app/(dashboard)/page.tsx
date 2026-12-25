'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { usePermission } from '@/hooks/usePermission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROLE_LABELS } from '@/constants';
import { RoleName } from '@/types';
import SummaryCards from '@/components/dashboard/SummaryCards';
import ContentTrendChart from '@/components/dashboard/ContentTrendChart';
import RecentActivityFeed from '@/components/dashboard/RecentActivityFeed';
import SecurityAlertPanel from '@/components/dashboard/SecurityAlertPanel';
import ConnectedServices from '@/components/dashboard/ConnectedServices';

const PERIOD_OPTIONS = [
  { label: '오늘', value: 'today' },
  { label: '이번 주', value: 'week' },
  { label: '이번 달', value: 'month' },
] as const;

export default function DashboardPage() {
  const { user } = useAuth();
  const { canManageSecurityAlerts } = usePermission();
  const [period, setPeriod] = useState('today');
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const interval = setInterval(triggerRefresh, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [triggerRefresh]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {user?.name}님, 환영합니다
          </h2>
          <p className="text-muted-foreground mt-1">
            <Badge variant="outline" className="mr-1.5 font-normal">
              {user?.role ? ROLE_LABELS[user.role as RoleName] : ''}
            </Badge>
            대시보드 개요
          </p>
        </div>
        <div className="flex gap-1">
          {PERIOD_OPTIONS.map((option) => (
            <Button
              key={option.value}
              variant={period === option.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPeriod(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Connected Services */}
      <ConnectedServices />

      {/* KPI Cards */}
      <SummaryCards key={`summary-${refreshKey}`} period={period} />

      {/* Trend Chart + Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3">
          <ContentTrendChart key={`trend-${refreshKey}`} />
        </div>
        <div className="lg:col-span-2">
          <RecentActivityFeed key={`feed-${refreshKey}`} />
        </div>
      </div>

      {/* Security Alerts (SUPERADMIN only) */}
      {canManageSecurityAlerts && (
        <SecurityAlertPanel key={`security-${refreshKey}`} />
      )}
    </div>
  );
}
