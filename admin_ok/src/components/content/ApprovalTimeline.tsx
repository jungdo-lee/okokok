'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { API } from '@/constants';
import { ContentApproval } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import { CheckCircle, XCircle, Send, Undo2, BookOpen } from 'lucide-react';

const ACTION_CONFIG: Record<string, { label: string; icon: React.ReactNode; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  REQUEST: { label: '검토 요청', icon: <Send className="h-3.5 w-3.5" />, variant: 'outline' },
  CANCEL: { label: '요청 철회', icon: <Undo2 className="h-3.5 w-3.5" />, variant: 'secondary' },
  APPROVE: { label: '승인', icon: <CheckCircle className="h-3.5 w-3.5" />, variant: 'default' },
  REJECT: { label: '반려', icon: <XCircle className="h-3.5 w-3.5" />, variant: 'destructive' },
  PUBLISH: { label: '발행', icon: <BookOpen className="h-3.5 w-3.5" />, variant: 'default' },
};

interface ApprovalTimelineProps {
  contentId: string;
}

export function ApprovalTimeline({ contentId }: ApprovalTimelineProps) {
  const [approvals, setApprovals] = useState<ContentApproval[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try {
        const res = await globalThis.fetch(`${API.CONTENTS}/${contentId}/approvals`);
        const json: ApiResponse<ContentApproval[]> = await res.json();
        if (json.success && json.data) {
          setApprovals(json.data);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [contentId]);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (approvals.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">승인 이력이 없습니다.</p>;
  }

  return (
    <div className="space-y-3">
      {approvals.map((item) => {
        const config = ACTION_CONFIG[item.action] || { label: item.action, icon: null, variant: 'secondary' as const };
        return (
          <div key={item.id} className="flex items-start gap-3 rounded-lg border p-3">
            <div className="mt-0.5">{config.icon}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Badge variant={config.variant} className="text-xs">{config.label}</Badge>
                <span className="text-xs text-muted-foreground">
                  {item.requester?.name || '알 수 없음'}
                </span>
              </div>
              {item.reason && (
                <p className="text-sm text-muted-foreground mt-1">{item.reason}</p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                {format(new Date(item.created_at), 'yyyy-MM-dd HH:mm')}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
