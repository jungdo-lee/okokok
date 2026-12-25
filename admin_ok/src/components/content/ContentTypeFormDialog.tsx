'use client';

import { useState, useEffect } from 'react';
import { API } from '@/constants';
import { ContentType, FieldSchema, SearchConfig } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { FieldSchemaEditor, SearchConfigEditor } from './SchemaFieldEditor';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface ContentTypeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contentType: ContentType | null;
  onSuccess: () => void;
}

export function ContentTypeFormDialog({
  open,
  onOpenChange,
  contentType,
  onSuccess,
}: ContentTypeFormDialogProps) {
  const isEdit = !!contentType;

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [fieldSchema, setFieldSchema] = useState<FieldSchema[]>([]);
  const [searchConfig, setSearchConfig] = useState<SearchConfig[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      if (contentType) {
        setName(contentType.name);
        setCode(contentType.code);
        setDescription(contentType.description || '');
        setFieldSchema(contentType.field_schema || []);
        setSearchConfig(contentType.search_config || []);
        setIsActive(contentType.is_active);
      } else {
        setName('');
        setCode('');
        setDescription('');
        setFieldSchema([]);
        setSearchConfig([]);
        setIsActive(true);
      }
      setErrors({});
    }
  }, [open, contentType]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = '이름을 입력해주세요.';
    if (!code.trim()) newErrors.code = '코드를 입력해주세요.';
    if (!/^[a-z0-9_-]+$/.test(code)) newErrors.code = '코드는 영문 소문자, 숫자, -, _만 사용 가능합니다.';
    if (fieldSchema.length === 0) newErrors.fields = '최소 1개 이상의 필드를 정의해주세요.';
    if (fieldSchema.some((f) => !f.name || !f.label)) {
      newErrors.fields = '모든 필드의 키와 표시 이름을 입력해주세요.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      const url = isEdit ? `${API.CONTENT_TYPES}/${contentType!.id}` : API.CONTENT_TYPES;
      const method = isEdit ? 'PUT' : 'POST';

      const body = {
        name,
        code,
        description: description || undefined,
        field_schema: fieldSchema,
        search_config: searchConfig,
        is_active: isActive,
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data: ApiResponse = await res.json();

      if (data.success) {
        toast.success(isEdit ? '컨텐츠 유형이 수정되었습니다.' : '컨텐츠 유형이 생성되었습니다.');
        onSuccess();
      } else {
        toast.error(data.error || '처리에 실패했습니다.');
      }
    } catch {
      toast.error('처리 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{isEdit ? '컨텐츠 유형 수정' : '컨텐츠 유형 추가'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? '컨텐츠 유형의 스키마를 수정합니다.'
              : '새 컨텐츠 유형을 정의합니다. 필드 스키마가 동적 폼을 생성합니다.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto pr-4">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="ct_name">유형 이름 *</Label>
                  <Input
                    id="ct_name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="예: 공지사항"
                    disabled={isLoading}
                  />
                  {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ct_code">유형 코드 *</Label>
                  <Input
                    id="ct_code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                    placeholder="예: notice"
                    disabled={isLoading || isEdit}
                  />
                  {errors.code && <p className="text-xs text-destructive">{errors.code}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ct_desc">설명</Label>
                <Input
                  id="ct_desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="이 컨텐츠 유형에 대한 설명"
                  disabled={isLoading}
                />
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  id="ct_active"
                  checked={isActive}
                  onCheckedChange={setIsActive}
                  disabled={isLoading}
                />
                <Label htmlFor="ct_active">활성 상태</Label>
              </div>

              <Separator />

              <FieldSchemaEditor fields={fieldSchema} onChange={setFieldSchema} disabled={isLoading} />
              {errors.fields && <p className="text-xs text-destructive">{errors.fields}</p>}

              <Separator />

              <SearchConfigEditor
                config={searchConfig}
                fields={fieldSchema}
                onChange={setSearchConfig}
                disabled={isLoading}
              />
            </div>
          </div>

          <DialogFooter className="mt-4 flex-shrink-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              취소
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? '수정' : '생성'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
