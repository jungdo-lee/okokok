'use client';

import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { API } from '@/constants';
import { ContentApproval } from '@/types/content';
import { ApiResponse } from '@/types/auth';

interface RejectionBannerProps {
  contentId: string;
  status: string;
}

export function RejectionBanner({ contentId, status }: RejectionBannerProps) {
  const [rejection, setRejection] = useState<ContentApproval | null>(null);

  useEffect(() => {
    if (status !== 'draft') {
      setRejection(null);
      return;
    }
    async function fetchLatestReject() {
      try {
        const res = await fetch(`${API.CONTENTS}/${contentId}/approvals`);
        const json: ApiResponse<ContentApproval[]> = await res.json();
        if (json.success && json.data) {
          const latestReject = json.data.find((a) => a.action === 'REJECT');
          setRejection(latestReject || null);
        }
      } catch {
        // ignore
      }
    }
    fetchLatestReject();
  }, [contentId, status]);

  if (!rejection) return null;

  return (
    <Alert variant="destructive" className="border-red-200 bg-red-50">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>검토 반려됨</AlertTitle>
      <AlertDescription>
        <span className="font-medium">{rejection.requester?.name || '관리자'}</span>님이 반려하였습니다.
        {rejection.reason && (
          <span className="block mt-1">사유: {rejection.reason}</span>
        )}
      </AlertDescription>
    </Alert>
  );
}
