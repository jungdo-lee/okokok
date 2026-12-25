'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ReasonDialog } from '@/components/common/ReasonDialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { API } from '@/constants';
import { ApiResponse } from '@/types/auth';
import { toast } from 'sonner';
import { Send, Undo2, CheckCircle, XCircle, BookOpen, Zap } from 'lucide-react';

interface ApprovalActionBarProps {
  contentId: string;
  status: string;
  isCreator: boolean;
  isSuperAdmin: boolean;
  canWrite: boolean;
  onStatusChange: () => void;
}

export function ApprovalActionBar({
  contentId,
  status,
  isCreator,
  isSuperAdmin,
  canWrite,
  onStatusChange,
}: ApprovalActionBarProps) {
  const [loading, setLoading] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [directPublishOpen, setDirectPublishOpen] = useState(false);

  const callAction = async (action: string, body?: Record<string, unknown>) => {
    setLoading(true);
    try {
      const res = await fetch(`${API.CONTENTS}/${contentId}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('처리되었습니다.');
        onStatusChange();
      } else {
        toast.error(data.error || '처리에 실패했습니다.');
      }
    } catch {
      toast.error('오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleDirectPublish = async () => {
    setLoading(true);
    try {
      // SUPERADMIN bypass: directly update status to published
      const res = await fetch(`${API.CONTENTS}/${contentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'published' }),
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('직접 발행되었습니다.');
        onStatusChange();
      } else {
        toast.error(data.error || '발행에 실패했습니다.');
      }
    } catch {
      toast.error('오류가 발생했습니다.');
    } finally {
      setLoading(false);
      setDirectPublishOpen(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {/* DRAFT status actions */}
        {status === 'draft' && canWrite && (
          <>
            <Button
              size="sm"
              variant="outline"
              onClick={() => callAction('request-review')}
              disabled={loading}
            >
              <Send className="mr-1.5 h-3.5 w-3.5" />
              검토 요청
            </Button>
            {isSuperAdmin && (
              <Button
                size="sm"
                variant="default"
                onClick={() => setDirectPublishOpen(true)}
                disabled={loading}
              >
                <Zap className="mr-1.5 h-3.5 w-3.5" />
                직접 발행
              </Button>
            )}
          </>
        )}

        {/* REVIEW_REQUESTED status actions */}
        {status === 'review_requested' && (
          <>
            {(isCreator || isSuperAdmin) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => callAction('cancel-review')}
                disabled={loading}
              >
                <Undo2 className="mr-1.5 h-3.5 w-3.5" />
                요청 철회
              </Button>
            )}
            {isSuperAdmin && (
              <>
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => callAction('approve')}
                  disabled={loading}
                >
                  <CheckCircle className="mr-1.5 h-3.5 w-3.5" />
                  승인
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setRejectOpen(true)}
                  disabled={loading}
                >
                  <XCircle className="mr-1.5 h-3.5 w-3.5" />
                  반려
                </Button>
              </>
            )}
          </>
        )}

        {/* APPROVED status actions */}
        {status === 'approved' && (canWrite || isSuperAdmin) && (
          <Button
            size="sm"
            variant="default"
            onClick={() => setPublishOpen(true)}
            disabled={loading}
          >
            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
            발행
          </Button>
        )}
      </div>

      <ReasonDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="컨텐츠 반려"
        description="반려 사유를 입력해주세요. 작성자에게 전달됩니다."
        placeholder="반려 사유를 상세히 입력해주세요 (최소 10자)"
        minLength={10}
        confirmLabel="반려"
        variant="destructive"
        onConfirm={(reason) => {
          callAction('reject', { reason });
          setRejectOpen(false);
        }}
        isLoading={loading}
      />

      <ConfirmDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        title="컨텐츠 발행"
        description="이 컨텐츠를 발행하시겠습니까? 발행 후 공개됩니다."
        confirmLabel="발행"
        onConfirm={() => {
          callAction('publish');
          setPublishOpen(false);
        }}
        isLoading={loading}
      />

      <ConfirmDialog
        open={directPublishOpen}
        onOpenChange={setDirectPublishOpen}
        title="직접 발행"
        description="승인 절차를 건너뛰고 바로 발행하시겠습니까?"
        confirmLabel="직접 발행"
        onConfirm={handleDirectPublish}
        isLoading={loading}
      />
    </>
  );
}
