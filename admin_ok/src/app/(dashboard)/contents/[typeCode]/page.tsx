'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { API, CONTENT_STATUS_LABELS, CONTENT_STATUS_VARIANTS, PAGINATION } from '@/constants';
import { usePermission } from '@/hooks/usePermission';
import { ContentType, Content, ContentListResponse } from '@/types/content';
import { ApiResponse } from '@/types/auth';
import { DynamicContentForm } from '@/components/content/DynamicContentForm';
import { DynamicSearchFilters } from '@/components/content/DynamicSearchFilters';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { VersionTimeline } from '@/components/versioning/VersionTimeline';
import { VersionDiff } from '@/components/versioning/VersionDiff';
import { ContentTranslation } from '@/components/content/ContentTranslation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ApprovalActionBar } from '@/components/content/ApprovalActionBar';
import { ApprovalTimeline } from '@/components/content/ApprovalTimeline';
import { RejectionBanner } from '@/components/content/RejectionBanner';
import { ImportExportButtons } from '@/components/import-export/ImportExportButtons';
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, History, Languages, ClipboardCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';

export default function ContentListPage() {
  const params = useParams();
  const router = useRouter();
  const typeCode = (params?.typeCode ?? '') as string;
  const { canManageContents, isSuperAdmin } = usePermission();
  const currentUser = useAuthStore((state) => state.user);

  const [contentType, setContentType] = useState<ContentType | null>(null);
  const [contents, setContents] = useState<Content[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dynamicFilters, setDynamicFilters] = useState<Record<string, string>>({});

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [editContent, setEditContent] = useState<Content | null>(null);
  const [deleteContent, setDeleteContent] = useState<Content | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Version history states
  const [versionSheetOpen, setVersionSheetOpen] = useState(false);
  const [versionContentId, setVersionContentId] = useState<string | null>(null);
  const [diffVersions, setDiffVersions] = useState<{ v1: string; v2: string } | null>(null);

  // Approval states
  const [approvalSheetOpen, setApprovalSheetOpen] = useState(false);
  const [approvalContent, setApprovalContent] = useState<Content | null>(null);

  // Translation states
  const [translationSheetOpen, setTranslationSheetOpen] = useState(false);
  const [translationContent, setTranslationContent] = useState<Content | null>(null);

  // Fetch content type by code
  useEffect(() => {
    const fetchType = async () => {
      const res = await fetch(API.CONTENT_TYPES);
      const data: ApiResponse<ContentType[]> = await res.json();
      if (data.success && data.data) {
        const found = data.data.find((t) => t.code === typeCode);
        if (found) {
          setContentType(found);
        } else {
          router.push('/contents');
        }
      }
    };
    fetchType();
  }, [typeCode, router]);

  const fetchContents = useCallback(async () => {
    if (!contentType) return;
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        content_type_id: contentType.id,
        page: String(page),
        limit: String(PAGINATION.DEFAULT_LIMIT),
      });
      if (statusFilter && statusFilter !== 'all') {
        params.set('status', statusFilter);
      }

      const res = await fetch(`${API.CONTENTS}?${params}`);
      const data: ApiResponse<ContentListResponse> = await res.json();
      if (data.success && data.data) {
        let filteredData = data.data.data;

        // Apply dynamic filters client-side on JSONB data
        for (const [key, value] of Object.entries(dynamicFilters)) {
          if (!value || value === 'all') continue;

          // Handle date range filters
          if (key.endsWith('_from')) {
            const fieldName = key.replace('_from', '');
            filteredData = filteredData.filter((c) => {
              const fieldVal = c.data[fieldName] as string;
              return fieldVal && fieldVal >= value;
            });
            continue;
          }
          if (key.endsWith('_to')) {
            const fieldName = key.replace('_to', '');
            filteredData = filteredData.filter((c) => {
              const fieldVal = c.data[fieldName] as string;
              return fieldVal && fieldVal <= value;
            });
            continue;
          }

          // Handle boolean
          if (value === 'true' || value === 'false') {
            const boolVal = value === 'true';
            filteredData = filteredData.filter((c) => c.data[key] === boolVal);
            continue;
          }

          // Handle text/select
          filteredData = filteredData.filter((c) => {
            const fieldVal = c.data[key];
            if (typeof fieldVal === 'string') {
              return fieldVal.toLowerCase().includes(value.toLowerCase());
            }
            if (Array.isArray(fieldVal)) {
              return fieldVal.includes(value);
            }
            return String(fieldVal) === value;
          });
        }

        setContents(filteredData);
        setTotal(data.data.total);
        setTotalPages(data.data.total_pages);
      }
    } catch {
      toast.error('컨텐츠를 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [contentType, page, statusFilter, dynamicFilters]);

  useEffect(() => {
    fetchContents();
  }, [fetchContents]);

  const handleSubmit = async (data: Record<string, unknown>, status: string) => {
    if (!contentType) return;
    setIsSubmitting(true);
    try {
      const isEdit = !!editContent;
      const url = isEdit ? `${API.CONTENTS}/${editContent!.id}` : API.CONTENTS;
      const method = isEdit ? 'PUT' : 'POST';

      const body = isEdit
        ? { data, status }
        : { content_type_id: contentType.id, data, status };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result: ApiResponse = await res.json();
      if (result.success) {
        toast.success(isEdit ? '컨텐츠가 수정되었습니다.' : '컨텐츠가 생성되었습니다.');
        setFormOpen(false);
        setEditContent(null);
        fetchContents();
      } else {
        toast.error(result.error || '처리에 실패했습니다.');
      }
    } catch {
      toast.error('처리 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteContent) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API.CONTENTS}/${deleteContent.id}`, { method: 'DELETE' });
      const data: ApiResponse = await res.json();
      if (data.success) {
        toast.success('컨텐츠가 삭제되었습니다.');
        setDeleteContent(null);
        fetchContents();
      } else {
        toast.error(data.error || '삭제에 실패했습니다.');
      }
    } catch {
      toast.error('삭제 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setDynamicFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  // Determine visible table columns from field_schema (max 4 for readability)
  const visibleFields = contentType?.field_schema.slice(0, 4) || [];

  if (!contentType) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{contentType.name}</h1>
          {contentType.description && (
            <p className="text-sm text-muted-foreground mt-1">{contentType.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ImportExportButtons typeCode={typeCode} onImportComplete={fetchContents} />
          {canManageContents && (
            <Button
              onClick={() => {
                setEditContent(null);
                setFormOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              추가
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-36">
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="상태" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 상태</SelectItem>
              <SelectItem value="draft">임시저장</SelectItem>
              <SelectItem value="review_requested">검토 대기</SelectItem>
              <SelectItem value="approved">승인됨</SelectItem>
              <SelectItem value="published">게시</SelectItem>
              <SelectItem value="archived">보관</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DynamicSearchFilters
          searchConfig={contentType.search_config}
          fieldSchema={contentType.field_schema}
          filters={dynamicFilters}
          onFilterChange={handleFilterChange}
        />
      </div>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {visibleFields.map((f) => (
                <TableHead key={f.name}>{f.label}</TableHead>
              ))}
              <TableHead>상태</TableHead>
              <TableHead>작성자</TableHead>
              <TableHead>작성일</TableHead>
              {canManageContents && <TableHead className="w-20">관리</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {visibleFields.map((f) => (
                    <TableCell key={f.name}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  {canManageContents && <TableCell><Skeleton className="h-4 w-16" /></TableCell>}
                </TableRow>
              ))
            ) : contents.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={visibleFields.length + 3 + (canManageContents ? 1 : 0)}
                  className="text-center py-8 text-muted-foreground"
                >
                  컨텐츠가 없습니다.
                </TableCell>
              </TableRow>
            ) : (
              contents.map((content) => (
                <TableRow key={content.id}>
                  {visibleFields.map((f) => {
                    const val = content.data[f.name];
                    let display = '';
                    if (val === null || val === undefined) display = '-';
                    else if (typeof val === 'boolean') display = val ? '예' : '아니오';
                    else if (Array.isArray(val)) display = val.join(', ');
                    else display = String(val);

                    return (
                      <TableCell key={f.name} className="max-w-[200px] truncate">
                        {display}
                      </TableCell>
                    );
                  })}
                  <TableCell>
                    <Badge variant={CONTENT_STATUS_VARIANTS[content.status] || 'secondary'}>
                      {CONTENT_STATUS_LABELS[content.status] || content.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {content.creator?.name || '-'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(content.created_at), 'yyyy-MM-dd')}
                  </TableCell>
                  {canManageContents && (
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            setEditContent(content);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            setVersionContentId(content.id);
                            setVersionSheetOpen(true);
                          }}
                          title="버전 이력"
                        >
                          <History className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            setTranslationContent(content);
                            setTranslationSheetOpen(true);
                          }}
                          title="번역"
                        >
                          <Languages className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            setApprovalContent(content);
                            setApprovalSheetOpen(true);
                          }}
                          title="승인 이력"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          onClick={() => setDeleteContent(content)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            총 {total}건
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Dynamic Content Form Dialog */}
      {contentType && (
        <DynamicContentForm
          open={formOpen}
          onOpenChange={(open) => {
            setFormOpen(open);
            if (!open) setEditContent(null);
          }}
          fieldSchema={contentType.field_schema}
          title={editContent ? `${contentType.name} 수정` : `${contentType.name} 추가`}
          initialData={editContent?.data}
          initialStatus={editContent?.status}
          isLoading={isSubmitting}
          onSubmit={handleSubmit}
        />
      )}

      <ConfirmDialog
        open={!!deleteContent}
        onOpenChange={(open) => !open && setDeleteContent(null)}
        title="컨텐츠 삭제"
        description="이 컨텐츠를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
        confirmLabel="삭제"
        variant="destructive"
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />

      {/* Version History Sheet */}
      <Sheet open={versionSheetOpen} onOpenChange={setVersionSheetOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>버전 이력</SheetTitle>
            <SheetDescription>
              컨텐츠의 변경 이력을 확인하고 이전 버전으로 복원할 수 있습니다.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            {diffVersions ? (
              <VersionDiff
                contentId={versionContentId!}
                v1={diffVersions.v1}
                v2={diffVersions.v2}
                onClose={() => setDiffVersions(null)}
              />
            ) : (
              versionContentId && (
                <VersionTimeline
                  contentId={versionContentId}
                  onCompare={(v1, v2) => setDiffVersions({ v1, v2 })}
                  onRestore={() => {
                    fetchContents();
                    setVersionSheetOpen(false);
                  }}
                />
              )
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Approval Sheet */}
      <Sheet open={approvalSheetOpen} onOpenChange={setApprovalSheetOpen}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>승인 관리</SheetTitle>
            <SheetDescription>
              컨텐츠의 승인 상태를 관리하고 이력을 확인할 수 있습니다.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            {approvalContent && (
              <>
                <RejectionBanner contentId={approvalContent.id} status={approvalContent.status} />
                <ApprovalActionBar
                  contentId={approvalContent.id}
                  status={approvalContent.status}
                  isCreator={approvalContent.created_by === currentUser?.id}
                  isSuperAdmin={isSuperAdmin}
                  canWrite={canManageContents}
                  onStatusChange={() => {
                    fetchContents();
                    setApprovalSheetOpen(false);
                  }}
                />
                <div className="pt-4 border-t">
                  <h3 className="text-sm font-medium mb-3">승인 이력</h3>
                  <ApprovalTimeline contentId={approvalContent.id} />
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Translation Sheet */}
      <Sheet open={translationSheetOpen} onOpenChange={setTranslationSheetOpen}>
        <SheetContent className="w-full sm:max-w-3xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>컨텐츠 번역 관리</SheetTitle>
            <SheetDescription>
              다국어 번역을 추가하고 관리할 수 있습니다.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6">
            {translationContent && contentType && (
              <ContentTranslation
                contentId={translationContent.id}
                fieldSchema={contentType.field_schema}
                currentData={translationContent.data}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
