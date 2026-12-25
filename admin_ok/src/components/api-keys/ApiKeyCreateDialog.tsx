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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ApiKeyScopeSelector } from './ApiKeyScopeSelector';
import { Loader2 } from 'lucide-react';

interface ApiKeyCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (data: { full_key: string }) => void;
}

export default function ApiKeyCreateDialog({
  open,
  onOpenChange,
  onCreated,
}: ApiKeyCreateDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    key_type: 'LIVE',
    scopes: [] as string[],
    allowed_origins: '',
    rate_limit_per_minute: 60,
    rate_limit_per_day: 10000,
    expires_at: '',
  });

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setFormData({
        name: '',
        description: '',
        key_type: 'LIVE',
        scopes: [],
        allowed_origins: '',
        rate_limit_per_minute: 60,
        rate_limit_per_day: 10000,
        expires_at: '',
      });
    }
  }, [open]);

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
        key_type: formData.key_type,
        scopes: formData.scopes,
        allowed_origins: formData.allowed_origins
          ? formData.allowed_origins.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        rate_limit_per_minute: formData.rate_limit_per_minute,
        rate_limit_per_day: formData.rate_limit_per_day,
        expires_at: formData.expires_at || undefined,
      };

      const response = await fetch('/api/v1/api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'API 키 생성에 실패했습니다');
      }

      toast.success('API 키가 생성되었습니다');
      onCreated(result.data);
      onOpenChange(false);
    } catch (error) {
      console.error('API key creation error:', error);
      toast.error(error instanceof Error ? error.message : 'API 키 생성에 실패했습니다');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>새 API 키 생성</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <Label htmlFor="key_type">키 타입</Label>
            <Select
              value={formData.key_type}
              onValueChange={(value) => setFormData({ ...formData, key_type: value })}
              disabled={loading}
            >
              <SelectTrigger id="key_type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LIVE">LIVE</SelectItem>
                <SelectItem value="TEST">TEST</SelectItem>
              </SelectContent>
            </Select>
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
              생성
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
