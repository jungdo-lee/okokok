'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { API, FIELD_TYPE_LABELS } from '@/constants';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { ContentType } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import { ContentTypeFormDialog } from '@/components/content/ContentTypeFormDialog';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, Pencil, Trash2, FileText } from 'lucide-react';
import { toast } from 'sonner';

export default function ContentTypesPage() {
  const router = useRouter();
  const { hasAccess } = useMenuAccess('/contents/types');

  const [types, setTypes] = useState<ContentType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editType, setEditType] = useState<ContentType | null>(null);
  const [deleteType, setDeleteType] = useState<ContentType | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchTypes = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(API.CONTENT_TYPES);
      const data: ApiResponse<ContentType[]> = await res.json();
      if (data.success && data.data) {
        setTypes(data.data);
      }
    } catch {
      toast.error('컨텐츠 유형을 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasAccess) {
      router.push('/');
      return;
    }
    fetchTypes();
  }, [hasAccess, router, fetchTypes]);

  const handleDelete = async () => {
    if (!deleteType) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API.CONTENT_TYPES}/${deleteType.id}`, { method: 'DELETE' });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('컨텐츠 유형이 삭제되었습니다.');
        setDeleteType(null);
        fetchTypes();
      } else {
        toast.error(data.error || '삭제에 실패했습니다.');
      }
    } catch {
      toast.error('삭제 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFormSuccess = () => {
    setFormOpen(false);
    setEditType(null);
    fetchTypes();
  };

  if (!hasAccess) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">컨텐츠 유형 관리</h1>
          <p className="text-sm text-muted-foreground mt-1">
            컨텐츠 유형을 정의하면 필드 스키마에 따라 동적 폼이 자동 생성됩니다.
          </p>
        </div>
        <Button onClick={() => { setEditType(null); setFormOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />
          유형 추가
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-lg" />
          ))}
        </div>
      ) : types.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <FileText className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-muted-foreground">등록된 컨텐츠 유형이 없습니다.</p>
          <Button variant="outline" className="mt-4" onClick={() => setFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            첫 컨텐츠 유형 만들기
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {types.map((ct) => (
            <div
              key={ct.id}
              className="rounded-lg border p-4 space-y-3 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{ct.name}</h3>
                  <p className="text-xs text-muted-foreground font-mono">{ct.code}</p>
                </div>
                <Badge variant={ct.is_active ? 'default' : 'secondary'}>
                  {ct.is_active ? '활성' : '비활성'}
                </Badge>
              </div>

              {ct.description && (
                <p className="text-sm text-muted-foreground">{ct.description}</p>
              )}

              <div className="flex flex-wrap gap-1">
                {ct.field_schema.slice(0, 5).map((f) => (
                  <Badge key={f.name} variant="outline" className="text-xs">
                    {f.label} ({FIELD_TYPE_LABELS[f.type] || f.type})
                  </Badge>
                ))}
                {ct.field_schema.length > 5 && (
                  <Badge variant="outline" className="text-xs">
                    +{ct.field_schema.length - 5}
                  </Badge>
                )}
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => { setEditType(ct); setFormOpen(true); }}
                >
                  <Pencil className="mr-1 h-3.5 w-3.5" />
                  수정
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteType(ct)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ContentTypeFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditType(null);
        }}
        contentType={editType}
        onSuccess={handleFormSuccess}
      />

      <ConfirmDialog
        open={!!deleteType}
        onOpenChange={(open) => !open && setDeleteType(null)}
        title="컨텐츠 유형 삭제"
        description={`"${deleteType?.name}" 유형을 삭제하시겠습니까? 이 유형에 속한 컨텐츠가 있으면 삭제할 수 없습니다.`}
        confirmLabel="삭제"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </div>
  );
}
