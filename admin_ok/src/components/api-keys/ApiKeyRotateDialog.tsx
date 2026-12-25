'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';

interface ApiKeyRotateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiKeyId: string;
  apiKeyName: string;
  onRotated: (data: { full_key: string }) => void;
}

export default function ApiKeyRotateDialog({
  open,
  onOpenChange,
  apiKeyId,
  apiKeyName,
  onRotated,
}: ApiKeyRotateDialogProps) {
  const [loading, setLoading] = useState(false);
  const [gracePeriodHours, setGracePeriodHours] = useState('24');

  const handleRotate = async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/v1/api-keys/${apiKeyId}/rotate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          grace_period_hours: parseInt(gracePeriodHours),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'API 키 재발급에 실패했습니다');
      }

      toast.success('API 키가 재발급되었습니다');
      onRotated(result.data);
      onOpenChange(false);
    } catch (error) {
      console.error('API key rotation error:', error);
      toast.error(error instanceof Error ? error.message : 'API 키 재발급에 실패했습니다');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            API 키 재발급
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                기존 키가 무효화됩니다
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-200">
                새 키가 발급되면 유예 기간 이후 기존 키는 사용할 수 없게 됩니다.
                애플리케이션에서 새 키로 업데이트해야 합니다.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium">
              재발급할 API 키: <span className="text-primary">{apiKeyName}</span>
            </p>
          </div>

          <div className="space-y-3">
            <Label>유예 기간 선택</Label>
            <RadioGroup
              value={gracePeriodHours}
              onValueChange={setGracePeriodHours}
              disabled={loading}
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="0" id="grace-0" />
                <Label htmlFor="grace-0" className="font-normal cursor-pointer">
                  즉시 (기존 키 즉시 무효화)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="24" id="grace-24" />
                <Label htmlFor="grace-24" className="font-normal cursor-pointer">
                  24시간 (1일 유예)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="168" id="grace-168" />
                <Label htmlFor="grace-168" className="font-normal cursor-pointer">
                  7일 (168시간 유예)
                </Label>
              </div>
            </RadioGroup>
            <p className="text-xs text-muted-foreground">
              유예 기간 동안은 기존 키와 새 키 모두 사용 가능합니다
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            취소
          </Button>
          <Button
            onClick={handleRotate}
            disabled={loading}
            variant="default"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            재발급
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
