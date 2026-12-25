'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { API } from '@/constants';
import { Button } from '@/components/ui/button';
import {
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  FileUp,
} from 'lucide-react';
import { toast } from 'sonner';

interface FileUploaderProps {
  folderId: string | null;
  onUploadComplete: () => void;
}

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FILES = 20;

export default function FileUploader({ folderId, onUploadComplete }: FileUploaderProps) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const addFiles = useCallback((fileList: FileList | File[]) => {
    const files = Array.from(fileList);

    setItems((prev) => {
      const remaining = MAX_FILES - prev.length;
      if (remaining <= 0) {
        toast.error(`최대 ${MAX_FILES}개의 파일만 업로드할 수 있습니다.`);
        return prev;
      }

      const toAdd = files.slice(0, remaining);
      if (files.length > remaining) {
        toast.error(`${files.length - remaining}개의 파일이 제한 초과로 제외되었습니다.`);
      }

      const newItems: UploadItem[] = toAdd.map((file) => {
        const isOversize = file.size > MAX_FILE_SIZE;
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          progress: 0,
          status: isOversize ? 'error' : 'pending',
          error: isOversize ? '파일 크기가 10MB를 초과합니다.' : undefined,
        };
      });

      return [...prev, ...newItems];
    });
  }, []);

  // Clipboard paste support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const clipboardFiles = e.clipboardData?.files;
      if (clipboardFiles && clipboardFiles.length > 0) {
        e.preventDefault();
        addFiles(clipboardFiles);
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [addFiles]);

  const uploadFile = async (item: UploadItem): Promise<boolean> => {
    const formData = new FormData();
    formData.append('file', item.file);
    if (folderId) {
      formData.append('folder_id', folderId);
    }
    formData.append('alt_text', '');

    try {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: 'uploading', progress: 0 } : i))
      );

      const xhr = new XMLHttpRequest();

      const result = await new Promise<boolean>((resolve) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = Math.round((e.loaded / e.total) * 100);
            setItems((prev) =>
              prev.map((i) => (i.id === item.id ? { ...i, progress } : i))
            );
          }
        });

        xhr.addEventListener('load', () => {
          try {
            const data = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300 && data.success) {
              setItems((prev) =>
                prev.map((i) =>
                  i.id === item.id ? { ...i, status: 'success', progress: 100 } : i
                )
              );
              resolve(true);
            } else {
              setItems((prev) =>
                prev.map((i) =>
                  i.id === item.id
                    ? { ...i, status: 'error', error: data.error || '업로드에 실패했습니다.' }
                    : i
                )
              );
              resolve(false);
            }
          } catch {
            setItems((prev) =>
              prev.map((i) =>
                i.id === item.id ? { ...i, status: 'error', error: '응답 처리 오류' } : i
              )
            );
            resolve(false);
          }
        });

        xhr.addEventListener('error', () => {
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id ? { ...i, status: 'error', error: '네트워크 오류가 발생했습니다.' } : i
            )
          );
          resolve(false);
        });

        xhr.open('POST', API.MEDIA.UPLOAD);
        xhr.send(formData);
      });

      return result;
    } catch {
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, status: 'error', error: '업로드 중 오류가 발생했습니다.' } : i
        )
      );
      return false;
    }
  };

  const startUpload = async () => {
    const pendingItems = items.filter((i) => i.status === 'pending');
    if (pendingItems.length === 0) return;

    setIsUploading(true);
    let successCount = 0;
    let errorCount = 0;

    for (const item of pendingItems) {
      const ok = await uploadFile(item);
      if (ok) successCount++;
      else errorCount++;
    }

    setIsUploading(false);

    if (successCount > 0) {
      toast.success(`${successCount}개 파일 업로드 완료`);
      onUploadComplete();
    }
    if (errorCount > 0) {
      toast.error(`${errorCount}개 파일 업로드 실패`);
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCompleted = () => {
    setItems((prev) => prev.filter((i) => i.status !== 'success' && i.status !== 'error'));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (dropRef.current && !dropRef.current.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  const pendingCount = items.filter((i) => i.status === 'pending').length;
  const successCount = items.filter((i) => i.status === 'success').length;
  const errorCount = items.filter((i) => i.status === 'error').length;

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        ref={dropRef}
        className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          isDragOver
            ? 'border-primary bg-primary/5'
            : 'border-muted-foreground/25 hover:border-primary/50'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <FileUp className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          파일을 여기에 드래그하거나{' '}
          <button
            className="text-primary underline hover:no-underline"
            onClick={() => fileInputRef.current?.click()}
          >
            파일 선택
          </button>
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          최대 {MAX_FILES}개, 파일당 10MB 이하 | 클립보드 붙여넣기 지원
        </p>
      </div>

      {/* File list */}
      {items.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {items.length}개 파일
              {successCount > 0 && ` (${successCount}개 완료)`}
              {errorCount > 0 && ` (${errorCount}개 실패)`}
            </span>
            <div className="flex items-center gap-2">
              {(successCount > 0 || errorCount > 0) && (
                <Button variant="ghost" size="sm" onClick={clearCompleted}>
                  완료 항목 제거
                </Button>
              )}
              {pendingCount > 0 && (
                <Button size="sm" onClick={startUpload} disabled={isUploading}>
                  <Upload className="h-4 w-4 mr-1" />
                  {isUploading ? '업로드 중...' : `${pendingCount}개 업로드`}
                </Button>
              )}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
              >
                {item.status === 'success' && (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                )}
                {item.status === 'error' && (
                  <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                )}
                {(item.status === 'pending' || item.status === 'uploading') && (
                  <Upload className="h-4 w-4 text-muted-foreground shrink-0" />
                )}

                <div className="flex-1 min-w-0">
                  <p className="truncate">{item.file.name}</p>
                  {item.error && (
                    <p className="text-xs text-destructive">{item.error}</p>
                  )}
                  {item.status === 'uploading' && (
                    <div className="mt-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                </div>

                <span className="text-xs text-muted-foreground shrink-0">
                  {formatBytes(item.file.size)}
                </span>

                {item.status !== 'uploading' && (
                  <button
                    className="p-0.5 hover:bg-accent rounded text-muted-foreground hover:text-foreground shrink-0"
                    onClick={() => removeItem(item.id)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
