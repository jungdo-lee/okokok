'use client';

import { useState, useEffect, useCallback } from 'react';
import { API } from '@/constants';
import { MediaFile } from '@/types/media';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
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
import {
  X,
  Download,
  Copy,
  Trash2,
  Save,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  File,
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface MediaDetailProps {
  fileId: string | null;
  onClose: () => void;
  onUpdate: () => void;
  onDelete: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function FileTypeIcon({ mime, className }: { mime: string; className?: string }) {
  if (mime.startsWith('image/')) return <FileImage className={className} />;
  if (mime.startsWith('video/')) return <FileVideo className={className} />;
  if (mime.startsWith('audio/')) return <FileAudio className={className} />;
  if (mime.includes('pdf') || mime.includes('word') || mime.includes('document'))
    return <FileText className={className} />;
  return <File className={className} />;
}

export default function MediaDetail({ fileId, onClose, onUpdate, onDelete }: MediaDetailProps) {
  const [file, setFile] = useState<MediaFile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Editable fields
  const [altText, setAltText] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  const fetchFile = useCallback(async () => {
    if (!fileId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`${API.MEDIA.FILES}/${fileId}`);
      const data = await res.json();
      if (data.success && data.data) {
        setFile(data.data);
        setAltText(data.data.alt_text || '');
        setTagsInput((data.data.tags || []).join(', '));
      } else {
        toast.error(data.error || '파일 정보를 불러오지 못했습니다.');
      }
    } catch {
      toast.error('파일 정보를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [fileId]);

  useEffect(() => {
    fetchFile();
  }, [fetchFile]);

  const handleSave = async () => {
    if (!fileId || !file) return;
    setIsSaving(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`${API.MEDIA.FILES}/${fileId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alt_text: altText, tags }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('파일 정보가 저장되었습니다.');
        onUpdate();
        fetchFile();
      } else {
        toast.error(data.error || '파일 정보 저장에 실패했습니다.');
      }
    } catch {
      toast.error('파일 정보 저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!fileId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`${API.MEDIA.FILES}/${fileId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        toast.success('파일이 삭제되었습니다.');
        onDelete();
        onClose();
      } else {
        toast.error(data.error || '파일 삭제에 실패했습니다.');
      }
    } catch {
      toast.error('파일 삭제 중 오류가 발생했습니다.');
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const copyUrl = async () => {
    if (!file) return;
    try {
      await navigator.clipboard.writeText(file.public_url);
      toast.success('URL이 클립보드에 복사되었습니다.');
    } catch {
      toast.error('URL 복사에 실패했습니다.');
    }
  };

  if (!fileId) return null;

  return (
    <>
      <div className="fixed right-0 top-0 z-40 h-screen w-80 border-l bg-background shadow-lg flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
          <h3 className="font-semibold text-sm">파일 상세</h3>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1">
          {isLoading ? (
            <div className="p-4 space-y-4">
              <Skeleton className="w-full aspect-square rounded-md" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : file ? (
            <div className="p-4 space-y-4">
              {/* Preview */}
              {file.mime_type.startsWith('image/') ? (
                <div className="w-full rounded-md overflow-hidden bg-muted border">
                  <img
                    src={file.public_url}
                    alt={file.alt_text || file.original_name}
                    className="w-full h-auto object-contain max-h-64"
                  />
                </div>
              ) : (
                <div className="w-full aspect-video flex items-center justify-center bg-muted rounded-md border">
                  <FileTypeIcon mime={file.mime_type} className="h-16 w-16 text-muted-foreground" />
                </div>
              )}

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={copyUrl}>
                  <Copy className="h-3.5 w-3.5 mr-1" />
                  URL 복사
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => window.open(file.public_url, '_blank')}
                >
                  <Download className="h-3.5 w-3.5 mr-1" />
                  다운로드
                </Button>
              </div>

              <Separator />

              {/* Metadata */}
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-muted-foreground">파일명</span>
                  <p className="font-medium break-all">{file.original_name}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-muted-foreground">크기</span>
                    <p className="font-medium">{formatBytes(file.file_size)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">유형</span>
                    <p className="font-medium text-xs">{file.mime_type}</p>
                  </div>
                </div>
                {file.width && file.height && (
                  <div>
                    <span className="text-muted-foreground">해상도</span>
                    <p className="font-medium">
                      {file.width} x {file.height}
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-muted-foreground">등록일</span>
                    <p className="font-medium">{format(new Date(file.created_at), 'yyyy.MM.dd')}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">참조 수</span>
                    <p className="font-medium">{file.reference_count}</p>
                  </div>
                </div>
                {file.uploader?.name && (
                  <div>
                    <span className="text-muted-foreground">업로더</span>
                    <p className="font-medium">{file.uploader.name}</p>
                  </div>
                )}
              </div>

              <Separator />

              {/* Editable fields */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="alt-text" className="text-xs">
                    대체 텍스트 (alt)
                  </Label>
                  <Input
                    id="alt-text"
                    value={altText}
                    onChange={(e) => setAltText(e.target.value)}
                    placeholder="이미지 설명 입력"
                    className="h-8 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tags" className="text-xs">
                    태그 (쉼표로 구분)
                  </Label>
                  <Input
                    id="tags"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="태그1, 태그2, 태그3"
                    className="h-8 text-sm"
                  />
                  {tagsInput && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {tagsInput
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .map((tag, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                    </div>
                  )}
                </div>

                <Button size="sm" className="w-full" onClick={handleSave} disabled={isSaving}>
                  <Save className="h-3.5 w-3.5 mr-1" />
                  {isSaving ? '저장 중...' : '저장'}
                </Button>
              </div>

              <Separator />

              {/* Public URL */}
              <div className="space-y-1.5">
                <Label className="text-xs">공개 URL</Label>
                <div className="flex items-center gap-1">
                  <Input
                    value={file.public_url}
                    readOnly
                    className="h-8 text-xs font-mono"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={copyUrl}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Delete */}
              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                onClick={() => setShowDeleteDialog(true)}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" />
                파일 삭제
              </Button>
            </div>
          ) : (
            <div className="p-4 text-center text-sm text-muted-foreground">
              파일 정보를 불러올 수 없습니다.
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Delete confirmation dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>파일 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{file?.original_name}&quot; 파일을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
              {file && file.reference_count > 0 && (
                <span className="block mt-1 text-destructive font-medium">
                  이 파일은 {file.reference_count}곳에서 참조되고 있습니다.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
