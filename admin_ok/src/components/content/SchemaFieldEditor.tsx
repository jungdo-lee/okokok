'use client';

import { FieldSchema, FieldType, SearchConfig, SearchFilterType } from '@/types/content';
import { FIELD_TYPE_LABELS } from '@/constants';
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
import { Plus, Trash2, GripVertical } from 'lucide-react';

const FIELD_TYPES: FieldType[] = [
  'text', 'textarea', 'number', 'image', 'file',
  'select', 'multiselect', 'date', 'datetime',
  'boolean', 'url', 'richtext',
];

const SEARCH_FILTER_TYPES: { value: SearchFilterType; label: string }[] = [
  { value: 'text', label: '텍스트 검색' },
  { value: 'select', label: '선택 필터' },
  { value: 'dateRange', label: '날짜 범위' },
  { value: 'boolean', label: '예/아니오' },
];

// ─── Field Schema Editor ───

interface FieldSchemaEditorProps {
  fields: FieldSchema[];
  onChange: (fields: FieldSchema[]) => void;
  disabled?: boolean;
}

export function FieldSchemaEditor({ fields, onChange, disabled }: FieldSchemaEditorProps) {
  const addField = () => {
    onChange([...fields, { name: '', label: '', type: 'text', required: false }]);
  };

  const removeField = (index: number) => {
    onChange(fields.filter((_, i) => i !== index));
  };

  const updateField = (index: number, updates: Partial<FieldSchema>) => {
    const updated = fields.map((f, i) => (i === index ? { ...f, ...updates } : f));
    onChange(updated);
  };

  const needsOptions = (type: FieldType) => type === 'select' || type === 'multiselect';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">필드 스키마</Label>
        <Button type="button" variant="outline" size="sm" onClick={addField} disabled={disabled}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          필드 추가
        </Button>
      </div>

      {fields.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-lg">
          필드를 추가해주세요.
        </p>
      )}

      {fields.map((field, index) => (
        <div key={index} className="flex items-start gap-2 rounded-lg border p-3 bg-muted/30">
          <GripVertical className="mt-2.5 h-4 w-4 shrink-0 text-muted-foreground" />

          <div className="flex-1 grid grid-cols-2 gap-2">
            <div>
              <Input
                placeholder="필드 키 (영문)"
                value={field.name}
                onChange={(e) => updateField(index, { name: e.target.value })}
                disabled={disabled}
                className="text-xs"
              />
            </div>
            <div>
              <Input
                placeholder="표시 이름"
                value={field.label}
                onChange={(e) => updateField(index, { label: e.target.value })}
                disabled={disabled}
                className="text-xs"
              />
            </div>
            <div>
              <Select
                value={field.type}
                onValueChange={(v) => updateField(index, { type: v as FieldType })}
                disabled={disabled}
              >
                <SelectTrigger className="text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FIELD_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {FIELD_TYPE_LABELS[t] || t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={field.required || false}
                onCheckedChange={(v) => updateField(index, { required: v })}
                disabled={disabled}
              />
              <span className="text-xs text-muted-foreground">필수</span>
            </div>

            {needsOptions(field.type) && (
              <div className="col-span-2">
                <Input
                  placeholder="옵션 (쉼표 구분: 뉴스,이벤트,공지)"
                  value={field.options?.join(',') || ''}
                  onChange={(e) =>
                    updateField(index, {
                      options: e.target.value ? e.target.value.split(',').map((s) => s.trim()) : [],
                    })
                  }
                  disabled={disabled}
                  className="text-xs"
                />
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => removeField(index)}
            disabled={disabled}
            className="mt-1 h-8 w-8 p-0 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}

// ─── Search Config Editor ───

interface SearchConfigEditorProps {
  config: SearchConfig[];
  fields: FieldSchema[];
  onChange: (config: SearchConfig[]) => void;
  disabled?: boolean;
}

export function SearchConfigEditor({ config, fields, onChange, disabled }: SearchConfigEditorProps) {
  const addFilter = () => {
    onChange([...config, { field: '', label: '', type: 'text' }]);
  };

  const removeFilter = (index: number) => {
    onChange(config.filter((_, i) => i !== index));
  };

  const updateFilter = (index: number, updates: Partial<SearchConfig>) => {
    const updated = config.map((c, i) => (i === index ? { ...c, ...updates } : c));
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">조회 필터 설정</Label>
        <Button type="button" variant="outline" size="sm" onClick={addFilter} disabled={disabled}>
          <Plus className="mr-1 h-3.5 w-3.5" />
          필터 추가
        </Button>
      </div>

      {config.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-3 border border-dashed rounded-lg">
          조회 필터가 없습니다. (선택사항)
        </p>
      )}

      {config.map((filter, index) => (
        <div key={index} className="flex items-center gap-2 rounded-lg border p-2 bg-muted/30">
          <div className="flex-1 grid grid-cols-3 gap-2">
            <Select
              value={filter.field}
              onValueChange={(v) => {
                const f = fields.find((f) => f.name === v);
                updateFilter(index, { field: v, label: f?.label || v });
              }}
              disabled={disabled}
            >
              <SelectTrigger className="text-xs">
                <SelectValue placeholder="대상 필드" />
              </SelectTrigger>
              <SelectContent>
                {fields.map((f) => (
                  <SelectItem key={f.name} value={f.name}>
                    {f.label || f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              placeholder="필터 라벨"
              value={filter.label}
              onChange={(e) => updateFilter(index, { label: e.target.value })}
              disabled={disabled}
              className="text-xs"
            />

            <Select
              value={filter.type}
              onValueChange={(v) => updateFilter(index, { type: v as SearchFilterType })}
              disabled={disabled}
            >
              <SelectTrigger className="text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEARCH_FILTER_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => removeFilter(index)}
            disabled={disabled}
            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}
