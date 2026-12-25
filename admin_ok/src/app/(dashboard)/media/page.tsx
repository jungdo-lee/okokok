'use client';

import { useMenuAccess } from '@/hooks/useMenuAccess';
import MediaLibrary from '@/components/media/MediaLibrary';
import { AlertCircle } from 'lucide-react';

export default function MediaPage() {
  const { hasAccess } = useMenuAccess('/media');

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
        <AlertCircle className="h-10 w-10 text-muted-foreground mb-3" />
        <p className="text-muted-foreground font-medium">접근 권한이 없습니다</p>
        <p className="text-sm text-muted-foreground mt-1">
          이 메뉴에 대한 접근 권한이 부여되지 않았습니다. 권한 관리에서 설정해주세요.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">미디어 관리</h1>
        <p className="text-sm text-muted-foreground mt-1">
          이미지, 문서 등 미디어 파일을 관리합니다.
        </p>
      </div>
      <MediaLibrary />
    </div>
  );
}
