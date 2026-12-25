'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { API } from '@/constants';
import {
  FileText,
  Activity,
  ClipboardCheck,
  HardDrive,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { usePermission } from '@/hooks/usePermission';

interface SummaryData {
  content: {
    total: number;
    published: number;
    draft: number;
    change_percent: number;
  };
  activity: {
    today: number;
  };
  admins: {
    active_today: number;
    total_active: number;
  };
  storage: {
    total_bytes: number;
    total_mb: number;
  };
  pending_approvals: number;
  pending_registrations: number;
  scheduler: {
    active_jobs: number;
    failed_today: number;
  };
  public_api: {
    today_requests: number;
    active_keys: number;
    error_rate: number;
  };
}

interface SummaryCardsProps {
  period: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}

function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  changePercent?: number;
  color: string;
  alert?: boolean;
}

function KpiCard({ icon, label, value, sub, changePercent, color, alert }: KpiCardProps) {
  return (
    <Card className={alert ? 'border-orange-300 bg-orange-50/50' : ''}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${color}`}>
            {icon}
          </div>
          {changePercent !== undefined && changePercent !== 0 && (
            <div className={`flex items-center gap-0.5 text-xs font-medium ${
              changePercent > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {changePercent > 0 ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span>{Math.abs(changePercent)}%</span>
            </div>
          )}
        </div>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{label}</p>
        {sub && (
          <p className="text-[11px] text-muted-foreground/70 mt-0.5">{sub}</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function SummaryCards({ period }: SummaryCardsProps) {
  const { isSuperAdmin } = usePermission();
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchSummary() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API.DASHBOARD.SUMMARY}?period=${period}`);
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

    fetchSummary();
    return () => { cancelled = true; };
  }, [period]);

  const colCount = isSuperAdmin ? 4 : 3;

  if (loading) {
    return (
      <div className={`grid grid-cols-2 lg:grid-cols-${colCount} gap-4`}>
        {Array.from({ length: colCount }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-9 w-9 rounded-lg" />
                <Skeleton className="h-4 w-10" />
              </div>
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          {error || '데이터를 불러올 수 없습니다.'}
        </CardContent>
      </Card>
    );
  }

  const pendingTotal = data.pending_approvals + data.pending_registrations;

  const cards: KpiCardProps[] = [
    {
      icon: <FileText className="h-4 w-4 text-blue-600" />,
      label: '총 컨텐츠',
      value: formatNumber(data.content.total),
      sub: `게시 ${formatNumber(data.content.published)} · 임시저장 ${formatNumber(data.content.draft)}`,
      changePercent: data.content.change_percent,
      color: 'bg-blue-100',
    },
    {
      icon: <Activity className="h-4 w-4 text-purple-600" />,
      label: '오늘 활동',
      value: formatNumber(data.activity.today),
      sub: `로그인 ${data.admins.active_today}명 / 활성 관리자 ${data.admins.total_active}명`,
      color: 'bg-purple-100',
    },
    {
      icon: <HardDrive className="h-4 w-4 text-cyan-600" />,
      label: '저장소 사용량',
      value: formatBytes(data.storage.total_bytes),
      color: 'bg-cyan-100',
    },
  ];

  if (isSuperAdmin) {
    cards.push({
      icon: <ClipboardCheck className="h-4 w-4 text-orange-600" />,
      label: '처리 대기',
      value: formatNumber(pendingTotal),
      sub: pendingTotal > 0
        ? `승인 ${data.pending_approvals} · 가입 ${data.pending_registrations}`
        : '대기 항목 없음',
      color: 'bg-orange-100',
      alert: pendingTotal > 0,
    });
  }

  return (
    <div className={`grid grid-cols-2 ${isSuperAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
      {cards.map((card) => (
        <KpiCard key={card.label} {...card} />
      ))}
    </div>
  );
}
