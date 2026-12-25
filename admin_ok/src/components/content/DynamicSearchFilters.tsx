'use client';

import { SearchConfig, FieldSchema } from '@/types/content';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface DynamicSearchFiltersProps {
  searchConfig: SearchConfig[];
  fieldSchema: FieldSchema[];
  filters: Record<string, string>;
  onFilterChange: (key: string, value: string) => void;
}

export function DynamicSearchFilters({
  searchConfig,
  fieldSchema,
  filters,
  onFilterChange,
}: DynamicSearchFiltersProps) {
  if (searchConfig.length === 0) return null;

  const getFieldOptions = (fieldName: string): string[] => {
    const field = fieldSchema.find((f) => f.name === fieldName);
    return field?.options || [];
  };

  return (
    <div className="flex flex-wrap gap-3">
      {searchConfig.map((config) => {
        const value = filters[config.field] || '';

        switch (config.type) {
          case 'text':
            return (
              <div key={config.field} className="w-48">
                <Input
                  placeholder={config.label}
                  value={value}
                  onChange={(e) => onFilterChange(config.field, e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            );

          case 'select': {
            const options = getFieldOptions(config.field);
            return (
              <div key={config.field} className="w-40">
                <Select value={value} onValueChange={(v) => onFilterChange(config.field, v)}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder={config.label} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체</SelectItem>
                    {options.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          }

          case 'dateRange':
            return (
              <div key={config.field} className="flex items-center gap-1.5">
                <Input
                  type="date"
                  value={filters[`${config.field}_from`] || ''}
                  onChange={(e) => onFilterChange(`${config.field}_from`, e.target.value)}
                  className="h-9 text-sm w-36"
                />
                <span className="text-sm text-muted-foreground">~</span>
                <Input
                  type="date"
                  value={filters[`${config.field}_to`] || ''}
                  onChange={(e) => onFilterChange(`${config.field}_to`, e.target.value)}
                  className="h-9 text-sm w-36"
                />
              </div>
            );

          case 'boolean':
            return (
              <div key={config.field} className="w-32">
                <Select value={value} onValueChange={(v) => onFilterChange(config.field, v)}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder={config.label} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체</SelectItem>
                    <SelectItem value="true">예</SelectItem>
                    <SelectItem value="false">아니오</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
