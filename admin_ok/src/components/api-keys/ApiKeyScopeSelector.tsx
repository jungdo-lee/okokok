'use client';

import { useEffect, useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';

interface ContentType {
  id: string;
  code: string;
  name: string;
}

interface ApiKeyScopeSelectorProps {
  selectedScopes: string[];
  onScopesChange: (codes: string[]) => void;
  disabled?: boolean;
}

export function ApiKeyScopeSelector({ selectedScopes: value, onScopesChange: onChange, disabled }: ApiKeyScopeSelectorProps) {
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchContentTypes() {
      try {
        setLoading(true);
        const response = await fetch('/api/v1/content-types');
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || '콘텐츠 타입을 불러오는데 실패했습니다');
        }

        if (result.success && Array.isArray(result.data)) {
          setContentTypes(result.data);
        } else {
          throw new Error('잘못된 응답 형식입니다');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다');
      } finally {
        setLoading(false);
      }
    }

    fetchContentTypes();
  }, []);

  const handleToggle = (code: string) => {
    const newValue = value.includes(code)
      ? value.filter((c) => c !== code)
      : [...value, code];
    onChange(newValue);
  };

  const handleSelectAll = () => {
    if (value.length === contentTypes.length) {
      onChange([]);
    } else {
      onChange(contentTypes.map((ct) => ct.code));
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (contentTypes.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        사용 가능한 콘텐츠 타입이 없습니다
      </div>
    );
  }

  const isAllSelected = value.length === contentTypes.length;
  const isEmpty = value.length === 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">
          콘텐츠 타입 권한
        </label>
        <button
          type="button"
          onClick={handleSelectAll}
          className="text-xs text-primary hover:underline"
        >
          {isAllSelected ? '전체 해제' : '전체 선택'}
        </button>
      </div>

      {isEmpty && (
        <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
          선택하지 않으면 모든 콘텐츠 타입에 접근 가능합니다
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {contentTypes.map((contentType) => (
          <div
            key={contentType.id}
            className="flex items-center space-x-2 p-2 rounded hover:bg-muted/50 transition-colors"
          >
            <Checkbox
              id={`scope-${contentType.code}`}
              checked={value.includes(contentType.code)}
              onCheckedChange={() => handleToggle(contentType.code)}
              disabled={disabled}
            />
            <label
              htmlFor={`scope-${contentType.code}`}
              className="text-sm cursor-pointer flex-1 select-none"
            >
              <span className="font-medium">{contentType.name}</span>
              <span className="text-muted-foreground ml-2 text-xs">
                ({contentType.code})
              </span>
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}
