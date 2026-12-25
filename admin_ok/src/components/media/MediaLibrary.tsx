'use client';

import { useState, useEffect, useCallback } from 'react';
import { API, PAGINATION } from '@/constants';
import { MediaFolder, MediaFile } from '@/types/media';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import FolderTree from './FolderTree';
import MediaGrid from './MediaGrid';
import FileUploader from './FileUploader';
import MediaDetail from './MediaDetail';
import {
  Search,
  Upload,
  LayoutGrid,
  List,
  Trash2,
  FolderInput,
  ChevronRight,
  X,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { toast } from 'sonner';

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function MediaLibrary() {
  // Core state
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Selection / navigation
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedFileIds, setSelectedFileIds] = useState<string[]>([]);
  const [viewingFileId, setViewingFileId] = useState<string | null>(null);

  // UI mode
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showUploader, setShowUploader] = useState(false);

  // Search and sort
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: PAGINATION.DEFAULT_LIMIT,
    total: 0,
    totalPages: 0,
  });

  // Bulk action dialogs
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [showBulkMoveDialog, setShowBulkMoveDialog] = useState(false);
  const [moveFolderId, setMoveFolderId] = useState<string | null>(null);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  // Fetch folders
  const fetchFolders = useCallback(async () => {
    try {
      const res = await fetch(API.MEDIA.FOLDERS);
      const data = await res.json();
      if (data.success && data.data) {
        setFolders(data.data);
      }
    } catch {
      // silent
    }
  }, []);

  // Fetch files
  const fetchFiles = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedFolderId) params.set('folder_id', selectedFolderId);
      if (searchQuery) params.set('search', searchQuery);
      params.set('sort', sortBy);
      params.set('order', sortOrder);
      params.set('page', pagination.page.toString());
      params.set('limit', pagination.limit.toString());

      const res = await fetch(`${API.MEDIA.FILES}?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        const result = json.data;
        setFiles(result.data || []);
        setPagination((prev) => ({
          ...prev,
          total: result.total || 0,
          totalPages: result.total_pages || 0,
        }));
      }
    } catch {
      toast.error('파일 목록을 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedFolderId, searchQuery, sortBy, sortOrder, pagination.page, pagination.limit]);

  useEffect(() => {
    fetchFolders();
  }, [fetchFolders]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // Reset page on filter change
  useEffect(() => {
    setPagination((prev) => ({ ...prev, page: 1 }));
  }, [selectedFolderId, searchQuery, sortBy, sortOrder]);

  // Handlers
  const handleSelectFolder = (id: string | null) => {
    setSelectedFolderId(id);
    setSelectedFileIds([]);
  };

  const handleSelectFile = (id: string) => {
    setViewingFileId(id);
  };

  const handleToggleSelect = (id: string) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (ids: string[]) => {
    setSelectedFileIds(ids);
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    if (selectedFileIds.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const res = await fetch(API.MEDIA.BULK_DELETE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedFileIds }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`${selectedFileIds.length}개 파일이 삭제되었습니다.`);
        setSelectedFileIds([]);
        fetchFiles();
      } else {
        toast.error(data.error || '파일 삭제에 실패했습니다.');
      }
    } catch {
      toast.error('파일 삭제 중 오류가 발생했습니다.');
    } finally {
      setIsBulkProcessing(false);
      setShowBulkDeleteDialog(false);
    }
  };

  // Bulk move
  const handleBulkMove = async () => {
    if (selectedFileIds.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const res = await fetch(API.MEDIA.BULK_MOVE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedFileIds, folder_id: moveFolderId }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`${selectedFileIds.length}개 파일이 이동되었습니다.`);
        setSelectedFileIds([]);
        fetchFiles();
      } else {
        toast.error(data.error || '파일 이동에 실패했습니다.');
      }
    } catch {
      toast.error('파일 이동 중 오류가 발생했습니다.');
    } finally {
      setIsBulkProcessing(false);
      setShowBulkMoveDialog(false);
    }
  };

  // Build breadcrumb
  const getBreadcrumb = (): { id: string | null; name: string }[] => {
    const crumbs: { id: string | null; name: string }[] = [{ id: null, name: '전체' }];
    if (!selectedFolderId) return crumbs;

    const folderMap = new Map(folders.map((f) => [f.id, f]));
    const path: MediaFolder[] = [];
    let current = folderMap.get(selectedFolderId);
    while (current) {
      path.unshift(current);
      current = current.parent_id ? folderMap.get(current.parent_id) : undefined;
    }
    for (const f of path) {
      crumbs.push({ id: f.id, name: f.name });
    }
    return crumbs;
  };

  const breadcrumb = getBreadcrumb();

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap pb-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="파일 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9"
          />
        </div>

        {/* Sort */}
        <Select value={`${sortBy}:${sortOrder}`} onValueChange={(val) => {
          const [by, order] = val.split(':');
          setSortBy(by);
          setSortOrder(order as 'asc' | 'desc');
        }}>
          <SelectTrigger className="w-40 h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="date:desc">최신순</SelectItem>
            <SelectItem value="date:asc">오래된순</SelectItem>
            <SelectItem value="name:asc">이름 오름차순</SelectItem>
            <SelectItem value="name:desc">이름 내림차순</SelectItem>
            <SelectItem value="size:desc">크기 큰순</SelectItem>
            <SelectItem value="size:asc">크기 작은순</SelectItem>
          </SelectContent>
        </Select>

        {/* View toggle */}
        <div className="flex items-center border rounded-md">
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-9 w-9 rounded-r-none"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            className="h-9 w-9 rounded-l-none"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>

        {/* Upload button */}
        <Button onClick={() => setShowUploader(!showUploader)}>
          <Upload className="h-4 w-4 mr-1.5" />
          업로드
        </Button>
      </div>

      {/* Bulk actions bar */}
      {selectedFileIds.length > 0 && (
        <div className="flex items-center gap-2 py-2 px-3 mb-2 bg-accent/50 rounded-md">
          <Badge variant="secondary">{selectedFileIds.length}개 선택</Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setMoveFolderId(null);
              setShowBulkMoveDialog(true);
            }}
          >
            <FolderInput className="h-4 w-4 mr-1" />
            이동
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowBulkDeleteDialog(true)}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            삭제
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={() => setSelectedFileIds([])}
          >
            <X className="h-4 w-4 mr-1" />
            선택 해제
          </Button>
        </div>
      )}

      {/* Upload area */}
      {showUploader && (
        <div className="mb-3 p-3 border rounded-lg bg-muted/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">파일 업로드</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setShowUploader(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <FileUploader
            folderId={selectedFolderId}
            onUploadComplete={() => {
              fetchFiles();
              setShowUploader(false);
            }}
          />
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-1 min-h-0 border rounded-lg overflow-hidden">
        {/* Folder tree sidebar */}
        <div className="w-56 border-r shrink-0 bg-muted/20">
          <FolderTree
            folders={folders}
            selectedFolderId={selectedFolderId}
            onSelectFolder={handleSelectFolder}
            onRefresh={fetchFolders}
          />
        </div>

        {/* Files area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Breadcrumb */}
          <div className="flex items-center gap-1 px-3 py-2 border-b text-sm text-muted-foreground bg-muted/10">
            {breadcrumb.map((crumb, idx) => (
              <span key={crumb.id ?? 'root'} className="flex items-center gap-1">
                {idx > 0 && <ChevronRight className="h-3 w-3" />}
                <button
                  className={`hover:text-foreground transition-colors ${
                    idx === breadcrumb.length - 1 ? 'text-foreground font-medium' : ''
                  }`}
                  onClick={() => handleSelectFolder(crumb.id)}
                >
                  {crumb.name}
                </button>
              </span>
            ))}
            <span className="ml-auto text-xs">
              {pagination.total}개 파일
            </span>
          </div>

          {/* Grid / List */}
          <ScrollArea className="flex-1">
            <div className="p-3">
              <MediaGrid
                files={files}
                viewMode={viewMode}
                selectedIds={selectedFileIds}
                onSelectFile={handleSelectFile}
                onToggleSelect={handleToggleSelect}
                onSelectAll={handleSelectAll}
                isLoading={isLoading}
              />
            </div>
          </ScrollArea>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-1 py-2 border-t">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={pagination.page <= 1}
                onClick={() => setPagination((p) => ({ ...p, page: 1 }))}
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={pagination.page <= 1}
                onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {generatePageNumbers(pagination.page, pagination.totalPages).map((p, idx) =>
                p === -1 ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-muted-foreground">
                    ...
                  </span>
                ) : (
                  <Button
                    key={p}
                    variant={p === pagination.page ? 'outline' : 'ghost'}
                    size="icon"
                    className="h-8 w-8 text-xs"
                    onClick={() => setPagination((prev) => ({ ...prev, page: p }))}
                  >
                    {p}
                  </Button>
                )
              )}

              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setPagination((p) => ({ ...p, page: p.totalPages }))
                }
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      {viewingFileId && (
        <MediaDetail
          fileId={viewingFileId}
          onClose={() => setViewingFileId(null)}
          onUpdate={fetchFiles}
          onDelete={() => {
            setViewingFileId(null);
            fetchFiles();
          }}
        />
      )}

      {/* Bulk delete dialog */}
      <AlertDialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>파일 일괄 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              선택한 {selectedFileIds.length}개의 파일을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={isBulkProcessing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isBulkProcessing ? '삭제 중...' : '삭제'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk move dialog */}
      <Dialog open={showBulkMoveDialog} onOpenChange={setShowBulkMoveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>파일 이동</DialogTitle>
            <DialogDescription>
              {selectedFileIds.length}개 파일을 이동할 폴더를 선택하세요.
            </DialogDescription>
          </DialogHeader>
          <div className="border rounded-md h-60">
            <ScrollArea className="h-full">
              <FolderTree
                folders={folders}
                selectedFolderId={moveFolderId}
                onSelectFolder={setMoveFolderId}
                onRefresh={fetchFolders}
              />
            </ScrollArea>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkMoveDialog(false)}>
              취소
            </Button>
            <Button onClick={handleBulkMove} disabled={isBulkProcessing}>
              {isBulkProcessing ? '이동 중...' : '이동'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function generatePageNumbers(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: number[] = [];
  pages.push(1);

  if (current > 3) pages.push(-1); // ellipsis

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) pages.push(-1); // ellipsis

  pages.push(total);

  return pages;
}
