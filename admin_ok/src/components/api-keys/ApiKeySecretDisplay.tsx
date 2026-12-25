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
import { Copy, Check, AlertTriangle } from 'lucide-react';

interface ApiKeySecretDisplayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fullKey: string;
}

export default function ApiKeySecretDisplay({
  open,
  onOpenChange,
  fullKey,
}: ApiKeySecretDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullKey);
      setCopied(true);
      toast.success('API 키가 클립보드에 복사되었습니다');

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error('Copy error:', error);
      toast.error('복사에 실패했습니다');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>API 키 발급 완료</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                이 키는 한 번만 표시됩니다
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-200">
                보안을 위해 이 키는 다시 표시되지 않습니다. 지금 안전한 곳에 저장하세요.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">API 키</label>
            <div className="relative">
              <div className="p-3 bg-muted rounded-lg font-mono text-sm break-all border">
                {fullKey}
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="absolute top-2 right-2"
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-1" />
                    복사됨
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-1" />
                    복사
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">사용 방법:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>HTTP 요청 헤더에 포함: <code className="text-xs bg-muted px-1 py-0.5 rounded">X-Api-Key: YOUR_API_KEY</code></li>
              <li>절대 공개 저장소나 클라이언트 코드에 노출하지 마세요</li>
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>
            확인
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
