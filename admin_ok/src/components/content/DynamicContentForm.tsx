'use client';

import { useState, useEffect } from 'react';
import { FieldSchema } from '@/types/content';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, Image, File, X } from 'lucide-react';
import MediaPicker from '@/components/media/MediaPicker';
import type { MediaPickerResult } from '@/types/media';
import RichTextField from '@/components/dynamic-form/RichTextField';

interface DynamicContentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fieldSchema: FieldSchema[];
  title: string;
  initialData?: Record<string, unknown>;
  initialStatus?: string;
  isLoading?: boolean;
  onSubmit: (data: Record<string, unknown>, status: string) => void;
}

export function DynamicContentForm({
  open,
  onOpenChange,
  fieldSchema,
  title,
  initialData,
  initialStatus,
  isLoading = false,
  onSubmit,
}: DynamicContentFormProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [status, setStatus] = useState('draft');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pickerField, setPickerField] = useState<string | null>(null);
  const pickerFieldSchema = pickerField ? fieldSchema.find(f => f.name === pickerField) : null;

  useEffect(() => {
    if (open) {
      if (initialData) {
        setFormData({ ...initialData });
      } else {
        const defaults: Record<string, unknown> = {};
        for (const field of fieldSchema) {
          if (field.type === 'boolean') defaults[field.name] = false;
          else if (field.type === 'number') defaults[field.name] = '';
          else if (field.type === 'multiselect') defaults[field.name] = [];
          else defaults[field.name] = '';
        }
        setFormData(defaults);
      }
      setStatus(initialStatus || 'draft');
      setErrors({});
    }
  }, [open, initialData, initialStatus, fieldSchema]);

  const setValue = (name: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    for (const field of fieldSchema) {
      if (field.required) {
        const val = formData[field.name];
        if (val === undefined || val === null || val === '') {
          newErrors[field.name] = `${field.label}을(를) 입력해주세요.`;
        }
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(formData, status);
  };

  const renderField = (field: FieldSchema) => {
    const value = formData[field.name];

    switch (field.type) {
      case 'image':
      case 'file':
        if (field.source === 'media_library') {
          const urlValue = (value as string) || '';
          return (
            <div className="space-y-2">
              {urlValue && (
                <div className="relative inline-block">
                  {field.type === 'image' ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={urlValue}
                      alt={field.label}
                      className="h-24 w-24 rounded-md border object-cover"
                    />
                  ) : (
                    <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="truncate max-w-[200px]">{urlValue.split('/').pop()}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setValue(field.name, '')}
                    className="absolute -top-1.5 -right-1.5 rounded-full bg-destructive p-0.5 text-white hover:bg-destructive/80"
                    disabled={isLoading}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPickerField(field.name)}
                  disabled={isLoading}
                >
                  <Image className="mr-1.5 h-4 w-4" />
                  라이브러리에서 선택
                </Button>
              </div>
            </div>
          );
        }
        return (
          <Input
            value={(value as string) || ''}
            onChange={(e) => setValue(field.name, e.target.value)}
            placeholder={field.placeholder || field.label}
            disabled={isLoading}
          />
        );

      case 'text':
      case 'url':
        return (
          <Input
            value={(value as string) || ''}
            onChange={(e) => setValue(field.name, e.target.value)}
            placeholder={field.placeholder || field.label}
            disabled={isLoading}
            type={field.type === 'url' ? 'url' : 'text'}
          />
        );

      case 'textarea':
        return (
          <textarea
            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={(value as string) || ''}
            onChange={(e) => setValue(field.name, e.target.value)}
            placeholder={field.placeholder || field.label}
            disabled={isLoading}
          />
        );

      case 'richtext':
        return (
          <RichTextField
            value={(value as string) || ''}
            onChange={(v) => setValue(field.name, v)}
            placeholder={field.placeholder || field.label}
            disabled={isLoading}
          />
        );

      case 'number':
        return (
          <Input
            type="number"
            value={value !== undefined && value !== null ? String(value) : ''}
            onChange={(e) => setValue(field.name, e.target.value ? Number(e.target.value) : '')}
            placeholder={field.placeholder || field.label}
            disabled={isLoading}
          />
        );

      case 'date':
        return (
          <Input
            type="date"
            value={(value as string) || ''}
            onChange={(e) => setValue(field.name, e.target.value)}
            disabled={isLoading}
          />
        );

      case 'datetime':
        return (
          <Input
            type="datetime-local"
            value={(value as string) || ''}
            onChange={(e) => setValue(field.name, e.target.value)}
            disabled={isLoading}
          />
        );

      case 'boolean':
        return (
          <div className="flex items-center gap-2 pt-1">
            <Switch
              checked={!!value}
              onCheckedChange={(v) => setValue(field.name, v)}
              disabled={isLoading}
            />
            <span className="text-sm text-muted-foreground">{value ? '예' : '아니오'}</span>
          </div>
        );

      case 'select':
        return (
          <Select
            value={(value as string) || ''}
            onValueChange={(v) => setValue(field.name, v)}
            disabled={isLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={`${field.label} 선택`} />
            </SelectTrigger>
            <SelectContent>
              {(field.options || []).map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'multiselect': {
        const selected = Array.isArray(value) ? (value as string[]) : [];
        return (
          <div className="flex flex-wrap gap-2">
            {(field.options || []).map((opt) => {
              const isChecked = selected.includes(opt);
              return (
                <label
                  key={opt}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer transition-colors ${
                    isChecked ? 'bg-primary/10 border-primary text-primary' : 'hover:bg-muted'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => {
                      const next = isChecked
                        ? selected.filter((s) => s !== opt)
                        : [...selected, opt];
                      setValue(field.name, next);
                    }}
                    disabled={isLoading}
                    className="sr-only"
                  />
                  {opt}
                </label>
              );
            })}
          </div>
        );
      }

      default:
        return (
          <Input
            value={(value as string) || ''}
            onChange={(e) => setValue(field.name, e.target.value)}
            placeholder={field.label}
            disabled={isLoading}
          />
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>필드를 작성하고 상태를 선택한 후 저장하세요.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[55vh] overflow-y-auto pr-2 space-y-4">
            {fieldSchema.map((field) => (
              <div key={field.name} className="space-y-1.5">
                <Label>
                  {field.label}
                  {field.required && <span className="text-destructive ml-0.5">*</span>}
                </Label>
                {renderField(field)}
                {errors[field.name] && (
                  <p className="text-xs text-destructive">{errors[field.name]}</p>
                )}
              </div>
            ))}

            <div className="space-y-1.5 pt-2 border-t">
              <Label>상태</Label>
              <Select value={status} onValueChange={setStatus} disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">임시저장</SelectItem>
                  <SelectItem value="review_requested">검토 대기</SelectItem>
                  <SelectItem value="approved">승인됨</SelectItem>
                  <SelectItem value="published">게시</SelectItem>
                  <SelectItem value="archived">보관</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              취소
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              저장
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>

      {pickerField && (
        <MediaPicker
          open={!!pickerField}
          onOpenChange={(open: boolean) => { if (!open) setPickerField(null); }}
          onSelect={(result: MediaPickerResult | MediaPickerResult[]) => {
            const picked = Array.isArray(result) ? result[0] : result;
            if (picked) {
              setValue(pickerField, picked.public_url);
            }
            setPickerField(null);
          }}
          multiple={false}
          accept={pickerFieldSchema?.accept}
        />
      )}
    </Dialog>
  );
}
