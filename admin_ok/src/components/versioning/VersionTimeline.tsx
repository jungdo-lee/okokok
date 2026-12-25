'use client';

import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { API } from '@/constants';
import { ContentVersion } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import { usePermission } from '@/hooks/usePermission';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { History, RotateCcw, GitCompare } from 'lucide-react';
import { toast } from 'sonner';

interface VersionTimelineProps {
  contentId: string;
  onCompare?: (v1: string, v2: string) => void;
  onRestore?: () => void;
}

export function VersionTimeline({ contentId, onCompare, onRestore }: VersionTimelineProps) {
  const { canManageContents } = usePermission();
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [restoreVersion, setRestoreVersion] = useState<ContentVersion | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [selectedVersions, setSelectedVersions] = useState<string[]>([]);

  useEffect(() => {
    fetchVersions();
  }, [contentId]);

  const fetchVersions = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API.CONTENTS}/${contentId}/versions?limit=50`);
      const data: ApiResponse<{ data: ContentVersion[] }> = await res.json();
      if (data.success && data.data?.data) {
        setVersions(data.data.data);
      }
    } catch {
      toast.error('버전 이력을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!restoreVersion) return;
    setIsRestoring(true);
    try {
      const res = await fetch(`${API.CONTENTS}/${contentId}/versions/${restoreVersion.id}/restore`, {
        method: 'POST',
      });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('버전이 복원되었습니다.');
        setRestoreVersion(null);
        fetchVersions();
        onRestore?.();
      } else {
        toast.error(data.error || '복원에 실패했습니다.');
      }
    } catch {
      toast.error('복원 중 오류가 발생했습니다.');
    } finally {
      setIsRestoring(false);
    }
  };

  const toggleVersionSelection = (versionId: string) => {
    setSelectedVersions((prev) => {
      if (prev.includes(versionId)) {
        return prev.filter((id) => id !== versionId);
      }
      if (prev.length >= 2) {
        return [prev[1], versionId];
      }
      return [...prev, versionId];
    });
  };

  const handleCompare = () => {
    if (selectedVersions.length === 2) {
      onCompare?.(selectedVersions[0], selectedVersions[1]);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <History className="mx-auto h-12 w-12 mb-2 opacity-50" />
        <p>버전 이력이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {selectedVersions.length === 2 && (
        <div className="flex items-center justify-between bg-muted p-3 rounded-lg">
          <p className="text-sm">2개의 버전이 선택되었습니다.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedVersions([])}>
              선택 해제
            </Button>
            <Button size="sm" onClick={handleCompare}>
              <GitCompare className="mr-2 h-4 w-4" />
              비교
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {versions.map((version) => {
          const isSelected = selectedVersions.includes(version.id);
          return (
            <div
              key={version.id}
              className={`border rounded-lg p-4 hover:bg-accent/50 transition-colors ${
                isSelected ? 'border-primary bg-accent/50' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">v{version.version_number}</Badge>
                    <span className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(version.created_at), { addSuffix: true, locale: ko })}
                    </span>
                    <span className="text-sm text-muted-foreground">·</span>
                    <span className="text-sm text-muted-foreground">{version.creator?.name || '알 수 없음'}</span>
                  </div>

                  {version.change_summary && (
                    <p className="text-sm mb-2">{version.change_summary}</p>
                  )}

                  {version.changed_fields && version.changed_fields.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {version.changed_fields.map((field) => (
                        <Badge key={field} variant="secondary" className="text-xs">
                          {field}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex gap-1 ml-4">
                  <Button
                    size="sm"
                    variant={isSelected ? 'default' : 'outline'}
                    onClick={() => toggleVersionSelection(version.id)}
                  >
                    {isSelected ? '선택됨' : '비교'}
                  </Button>
                  {canManageContents && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setRestoreVersion(version)}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <AlertDialog open={!!restoreVersion} onOpenChange={(open) => !open && setRestoreVersion(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>버전 복원</AlertDialogTitle>
            <AlertDialogDescription>
              v{restoreVersion?.version_number}로 복원하시겠습니까? 현재 상태는 자동으로 백업됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRestoring}>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore} disabled={isRestoring}>
              {isRestoring ? '복원 중...' : '복원'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
