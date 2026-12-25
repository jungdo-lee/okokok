'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { API } from '@/constants';

interface JobStatusToggleProps {
  jobId: string;
  jobName: string;
  isActive: boolean;
  onToggled: () => void;
}

export default function JobStatusToggle({ jobId, jobName, isActive, onToggled }: JobStatusToggleProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API.SCHEDULER.JOBS}/${jobId}/toggle`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        onToggled();
      } else {
        alert(json.error || '토글 실패');
      }
    } catch {
      alert('토글 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
      setShowConfirm(false);
    }
  };

  return (
    <>
      <Switch
        checked={isActive}
        disabled={loading}
        onCheckedChange={() => setShowConfirm(true)}
      />

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isActive ? '작업을 비활성화하시겠습니까?' : '작업을 활성화하시겠습니까?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              &apos;{jobName}&apos; 작업을 {isActive ? '비활성화' : '활성화'}합니다.
              {isActive
                ? ' 비활성화하면 더 이상 자동으로 실행되지 않습니다.'
                : ' 활성화하면 크론 표현식에 따라 자동으로 실행됩니다.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleToggle} disabled={loading}>
              {loading ? '처리 중...' : '확인'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
