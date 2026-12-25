'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { API } from '@/constants';
import { ContentType } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { FileText, ArrowRight } from 'lucide-react';

export default function ContentsPage() {
  const [types, setTypes] = useState<ContentType[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTypes = async () => {
      try {
        const res = await fetch(API.CONTENT_TYPES);
        const data: ApiResponse<ContentType[]> = await res.json();
        if (data.success && data.data) {
          setTypes(data.data.filter((t) => t.is_active));
        }
      } catch {
        // silent
      } finally {
        setIsLoading(false);
      }
    };
    fetchTypes();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">컨텐츠 관리</h1>
        <p className="text-sm text-muted-foreground mt-1">
          컨텐츠 유형을 선택하여 컨텐츠를 관리하세요.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      ) : types.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <FileText className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-muted-foreground">등록된 컨텐츠 유형이 없습니다.</p>
          <p className="text-sm text-muted-foreground mt-1">
            컨텐츠 유형 관리에서 먼저 유형을 만들어주세요.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {types.map((ct) => (
            <Link
              key={ct.id}
              href={`/contents/${ct.code}`}
              className="group rounded-lg border p-4 hover:shadow-md transition-all hover:border-primary/30"
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <h3 className="font-semibold group-hover:text-primary transition-colors">
                    {ct.name}
                  </h3>
                  {ct.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{ct.description}</p>
                  )}
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors mt-1" />
              </div>
              <div className="flex items-center gap-2 mt-3">
                <Badge variant="outline" className="text-xs">
                  {ct.field_schema.length}개 필드
                </Badge>
                <Badge variant="outline" className="text-xs font-mono">
                  {ct.code}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
