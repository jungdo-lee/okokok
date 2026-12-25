'use client';

import { useState, useEffect, useCallback } from 'react';
import { API } from '@/constants';
import { MediaFolder, MediaFile, MediaPickerResult } from '@/types/media';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import FolderTree from './FolderTree';
import FileUploader from './FileUploader';
import {
  Search,
  Upload,
  FileImage,
  FileText,
  FileVideo,
  File,
  CheckCircle2,
} from 'lucide-react';

interface MediaPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (result: MediaPickerResult | MediaPickerResult[]) => void;
  multiple?: boolean;
  accept?: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function FileIcon({ mime, className }: { mime: string; className?: string }) {
  if (mime.startsWith('image/')) return <FileImage className={className} />;
  if (mime.startsWith('video/')) return <FileVideo className={className} />;
  if (mime.includes('pdf') || mime.includes('word')) return <FileText className={className} />;
  return <File className={className} />;
}

export default function MediaPicker({
  open,
  onOpenChange,
  onSelect,
  multiple = false,
  accept,
}: MediaPickerProps) {
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [showUploader, setShowUploader] = useState(false);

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

  const fetchFiles = useCallback(async () => {
    setIsLoadingFiles(true);
    try {
      const params = new URLSearchParams();
      if (selectedFolderId) params.set('folder_id', selectedFolderId);
      if (searchQuery) params.set('search', searchQuery);
      if (accept) params.set('mime_type', accept);
      params.set('limit', '100');

      const res = await fetch(`${API.MEDIA.FILES}?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setFiles(json.data.data || []);
      }
    } catch {
      // silent
    } finally {
      setIsLoadingFiles(false);
    }
  }, [selectedFolderId, searchQuery, accept]);

  useEffect(() => {
    if (open) {
      fetchFolders();
      fetchFiles();
      setSelectedIds([]);
    }
  }, [open, fetchFolders, fetchFiles]);

  const toggleSelect = (id: string) => {
    if (multiple) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
      );
    } else {
      setSelectedIds((prev) => (prev.includes(id) ? [] : [id]));
    }
  };

  const handleConfirm = () => {
    const selected = files
      .filter((f) => selectedIds.includes(f.id))
      .map((f) => ({
        id: f.id,
        public_url: f.public_url,
        original_name: f.original_name,
        thumbnail_url: f.thumbnail_url,
      }));

    if (selected.length === 0) return;

    if (multiple) {
      onSelect(selected);
    } else {
      onSelect(selected[0]);
    }
    onOpenChange(false);
  };

  const filteredFiles = accept
    ? files.filter((f) => {
        if (accept.includes('*')) {
          const prefix = accept.split('/')[0];
          return f.mime_type.startsWith(prefix + '/');
        }
        return accept.split(',').some((a) => f.mime_type.includes(a.trim()));
      })
    : files;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-4 py-3 border-b shrink-0">
          <DialogTitle>미디어 선택</DialogTitle>
          <DialogDescription className="sr-only">
            미디어 파일을 선택하세요
          </DialogDescription>
        </DialogHeader>

        {/* Toolbar */}
        <div className="flex items-center gap-2 px-4 py-2 border-b shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="파일 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>
          <Button
            variant={showUploader ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowUploader(!showUploader)}
          >
            <Upload className="h-4 w-4 mr-1" />
            업로드
          </Button>
        </div>

        {/* Uploader */}
        {showUploader && (
          <div className="px-4 py-3 border-b shrink-0">
            <FileUploader
              folderId={selectedFolderId}
              onUploadComplete={() => {
                fetchFiles();
                setShowUploader(false);
              }}
            />
          </div>
        )}

        {/* Content */}
        <div className="flex flex-1 min-h-0">
          {/* Folder sidebar */}
          <div className="w-48 border-r shrink-0">
            <ScrollArea className="h-full">
              <FolderTree
                folders={folders}
                selectedFolderId={selectedFolderId}
                onSelectFolder={setSelectedFolderId}
                onRefresh={fetchFolders}
              />
            </ScrollArea>
          </div>

          {/* File grid */}
          <ScrollArea className="flex-1">
            <div className="p-3">
              {isLoadingFiles ? (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <Skeleton key={i} className="aspect-square rounded-md" />
                  ))}
                </div>
              ) : filteredFiles.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <File className="h-8 w-8 mb-2" />
                  <p className="text-sm">파일이 없습니다</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {filteredFiles.map((file) => {
                    const isSelected = selectedIds.includes(file.id);
                    const isImage = file.mime_type.startsWith('image/');

                    return (
                      <div
                        key={file.id}
                        className={`group relative rounded-md border overflow-hidden cursor-pointer transition-all ${
                          isSelected
                            ? 'ring-2 ring-primary border-primary'
                            : 'hover:border-primary/30'
                        }`}
                        onClick={() => toggleSelect(file.id)}
                      >
                        {/* Selection indicator */}
                        {isSelected && (
                          <div className="absolute top-1 right-1 z-10">
                            <CheckCircle2 className="h-5 w-5 text-primary fill-white" />
                          </div>
                        )}

                        {/* Thumbnail */}
                        <div className="aspect-square bg-muted flex items-center justify-center overflow-hidden">
                          {isImage && (file.thumbnail_url || file.public_url) ? (
                            <img
                              src={file.thumbnail_url || file.public_url}
                              alt={file.alt_text || file.original_name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <FileIcon
                              mime={file.mime_type}
                              className="h-8 w-8 text-muted-foreground"
                            />
                          )}
                        </div>

                        {/* Name */}
                        <div className="p-1.5">
                          <p className="text-[11px] truncate" title={file.original_name}>
                            {file.original_name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatBytes(file.file_size)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Footer */}
        <DialogFooter className="px-4 py-3 border-t shrink-0">
          <div className="flex items-center justify-between w-full">
            <span className="text-sm text-muted-foreground">
              {selectedIds.length > 0
                ? `${selectedIds.length}개 선택됨`
                : multiple
                ? '파일을 선택하세요 (여러 개 가능)'
                : '파일을 선택하세요'}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                취소
              </Button>
              <Button size="sm" onClick={handleConfirm} disabled={selectedIds.length === 0}>
                선택
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
