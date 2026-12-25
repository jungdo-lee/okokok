'use client';

import { useState, useEffect } from 'react';
import { API } from '@/constants';
import { ContentVersion } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { X } from 'lucide-react';
import { toast } from 'sonner';

interface DiffField {
  field: string;
  before: unknown;
  after: unknown;
  changed: boolean;
}

interface VersionDiffProps {
  contentId: string;
  v1: string;
  v2: string;
  onClose: () => void;
}

export function VersionDiff({ contentId, v1, v2, onClose }: VersionDiffProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [version1, setVersion1] = useState<ContentVersion | null>(null);
  const [version2, setVersion2] = useState<ContentVersion | null>(null);
  const [diff, setDiff] = useState<DiffField[]>([]);

  useEffect(() => {
    fetchDiff();
  }, [contentId, v1, v2]);

  const fetchDiff = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API.CONTENTS}/${contentId}/versions/diff?v1=${v1}&v2=${v2}`);
      const data: ApiResponse<{ version1: ContentVersion; version2: ContentVersion; diff: DiffField[] }> = await res.json();
      if (data.success && data.data) {
        setVersion1(data.data.version1);
        setVersion2(data.data.version2);
        setDiff(data.data.diff || []);
      } else {
        toast.error(data.error || '비교 정보를 불러오지 못했습니다.');
      }
    } catch {
      toast.error('비교 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatValue = (value: unknown): string => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'boolean') return value ? '예' : '아니오';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'object') return JSON.stringify(value, null, 2);
    return String(value);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <Badge variant="outline">v{version1?.version_number}</Badge>
            <p className="text-sm text-muted-foreground mt-1">
              {version1?.created_at && new Date(version1.created_at).toLocaleString('ko-KR')}
            </p>
          </div>
          <span className="text-muted-foreground">→</span>
          <div>
            <Badge variant="outline">v{version2?.version_number}</Badge>
            <p className="text-sm text-muted-foreground mt-1">
              {version2?.created_at && new Date(version2.created_at).toLocaleString('ko-KR')}
            </p>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[200px]">필드</TableHead>
              <TableHead>v{version1?.version_number}</TableHead>
              <TableHead>v{version2?.version_number}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {diff.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                  변경사항이 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              diff.map((item) => (
                <TableRow key={item.field} className={item.changed ? 'bg-yellow-50 dark:bg-yellow-950/20' : ''}>
                  <TableCell className="font-medium">
                    {item.field}
                    {item.changed && (
                      <Badge variant="outline" className="ml-2 text-xs">
                        변경됨
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell
                    className={`max-w-[300px] ${
                      item.changed ? 'bg-red-50 dark:bg-red-950/20' : ''
                    }`}
                  >
                    <pre className="text-sm whitespace-pre-wrap break-words">
                      {formatValue(item.before)}
                    </pre>
                  </TableCell>
                  <TableCell
                    className={`max-w-[300px] ${
                      item.changed ? 'bg-green-50 dark:bg-green-950/20' : ''
                    }`}
                  >
                    <pre className="text-sm whitespace-pre-wrap break-words">
                      {formatValue(item.after)}
                    </pre>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
