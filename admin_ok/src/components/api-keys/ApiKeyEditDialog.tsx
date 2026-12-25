'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiKeyScopeSelector } from './ApiKeyScopeSelector';
import { Loader2 } from 'lucide-react';

interface ApiKeyEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiKey: { id: string; name: string; description: string | null; key_type: string; scopes: string[]; allowed_origins: string[]; rate_limit_per_minute: number; rate_limit_per_day: number; expires_at: string | null };
  onUpdated: () => void;
}

export default function ApiKeyEditDialog({
  open,
  onOpenChange,
  apiKey,
  onUpdated,
}: ApiKeyEditDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    scopes: [] as string[],
    allowed_origins: '',
    rate_limit_per_minute: 60,
    rate_limit_per_day: 10000,
    expires_at: '',
  });

  // Update form data when apiKey prop changes
  useEffect(() => {
    if (apiKey && open) {
      setFormData({
        name: apiKey.name || '',
        description: apiKey.description || '',
        scopes: Array.isArray(apiKey.scopes) ? apiKey.scopes : [],
        allowed_origins: Array.isArray(apiKey.allowed_origins)
          ? apiKey.allowed_origins.join(', ')
          : '',
        rate_limit_per_minute: apiKey.rate_limit_per_minute || 60,
        rate_limit_per_day: apiKey.rate_limit_per_day || 10000,
        expires_at: apiKey.expires_at
          ? new Date(apiKey.expires_at).toISOString().slice(0, 16)
          : '',
      });
    }
  }, [apiKey, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error('API 키 이름을 입력해주세요');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        scopes: formData.scopes,
        allowed_origins: formData.allowed_origins
          ? formData.allowed_origins.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        rate_limit_per_minute: formData.rate_limit_per_minute,
        rate_limit_per_day: formData.rate_limit_per_day,
        expires_at: formData.expires_at || undefined,
      };

      const response = await fetch(`/api/v1/api-keys/${apiKey.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'API 키 수정에 실패했습니다');
      }

      toast.success('API 키가 수정되었습니다');
      onUpdated();
      onOpenChange(false);
    } catch (error) {
      console.error('API key update error:', error);
      toast.error(error instanceof Error ? error.message : 'API 키 수정에 실패했습니다');
    } finally {
      setLoading(false);
    }
  };

  if (!apiKey) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>API 키 수정</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>키 타입</Label>
            <div className="px-3 py-2 bg-muted rounded-md text-sm">
              {apiKey.key_type}
            </div>
            <p className="text-xs text-muted-foreground">
              키 타입은 수정할 수 없습니다
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">
              이름 <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="API 키 이름"
              disabled={loading}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">설명</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="API 키 설명 (선택사항)"
              disabled={loading}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>권한 범위 (Scopes)</Label>
            <ApiKeyScopeSelector
              selectedScopes={formData.scopes}
              onScopesChange={(scopes) => setFormData({ ...formData, scopes })}
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="allowed_origins">허용된 Origin (쉼표로 구분)</Label>
            <Input
              id="allowed_origins"
              value={formData.allowed_origins}
              onChange={(e) => setFormData({ ...formData, allowed_origins: e.target.value })}
              placeholder="https://example.com, https://app.example.com"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              여러 origin을 쉼표로 구분하여 입력하세요
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="rate_limit_per_minute">분당 요청 제한</Label>
              <Input
                id="rate_limit_per_minute"
                type="number"
                min="1"
                value={formData.rate_limit_per_minute}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    rate_limit_per_minute: parseInt(e.target.value) || 60,
                  })
                }
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rate_limit_per_day">일일 요청 제한</Label>
              <Input
                id="rate_limit_per_day"
                type="number"
                min="1"
                value={formData.rate_limit_per_day}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    rate_limit_per_day: parseInt(e.target.value) || 10000,
                  })
                }
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="expires_at">만료 일시 (선택사항)</Label>
            <Input
              id="expires_at"
              type="datetime-local"
              value={formData.expires_at}
              onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
              disabled={loading}
            />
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
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              수정
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
