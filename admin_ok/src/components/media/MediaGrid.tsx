'use client';

import { MediaFile } from '@/types/media';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import {
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  File,
  Upload,
} from 'lucide-react';
import { format } from 'date-fns';

interface MediaGridProps {
  files: MediaFile[];
  viewMode: 'grid' | 'list';
  selectedIds: string[];
  onSelectFile: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onSelectAll: (ids: string[]) => void;
  isLoading: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function mimeToLabel(mime: string): string {
  if (mime.startsWith('image/')) return '이미지';
  if (mime.startsWith('video/')) return '동영상';
  if (mime.startsWith('audio/')) return '오디오';
  if (mime.includes('pdf')) return 'PDF';
  if (mime.includes('word') || mime.includes('document')) return '문서';
  if (mime.includes('sheet') || mime.includes('excel')) return '스프레드시트';
  if (mime.includes('presentation') || mime.includes('powerpoint')) return '프레젠테이션';
  if (mime.includes('zip') || mime.includes('rar') || mime.includes('tar')) return '압축파일';
  if (mime.includes('text')) return '텍스트';
  return '파일';
}

function mimeToVariant(mime: string): 'default' | 'secondary' | 'outline' {
  if (mime.startsWith('image/')) return 'default';
  if (mime.startsWith('video/')) return 'secondary';
  return 'outline';
}

function FileIcon({ mime, className }: { mime: string; className?: string }) {
  if (mime.startsWith('image/')) return <FileImage className={className} />;
  if (mime.startsWith('video/')) return <FileVideo className={className} />;
  if (mime.startsWith('audio/')) return <FileAudio className={className} />;
  if (mime.includes('pdf') || mime.includes('word') || mime.includes('document'))
    return <FileText className={className} />;
  return <File className={className} />;
}

function FileThumbnail({
  file,
  size = 'large',
}: {
  file: MediaFile;
  size?: 'large' | 'small';
}) {
  const isImage = file.mime_type.startsWith('image/');
  const dimensions = size === 'large' ? 'w-full aspect-square' : 'h-10 w-10';

  if (isImage && file.thumbnail_url) {
    return (
      <div className={`${dimensions} overflow-hidden bg-muted rounded ${size === 'small' ? 'shrink-0' : ''}`}>
        <img
          src={file.thumbnail_url}
          alt={file.alt_text || file.original_name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  if (isImage && file.public_url) {
    return (
      <div className={`${dimensions} overflow-hidden bg-muted rounded ${size === 'small' ? 'shrink-0' : ''}`}>
        <img
          src={file.public_url}
          alt={file.alt_text || file.original_name}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dimensions} flex items-center justify-center bg-muted rounded ${size === 'small' ? 'shrink-0' : ''}`}
    >
      <FileIcon
        mime={file.mime_type}
        className={size === 'large' ? 'h-12 w-12 text-muted-foreground' : 'h-5 w-5 text-muted-foreground'}
      />
    </div>
  );
}

function GridView({
  files,
  selectedIds,
  onSelectFile,
  onToggleSelect,
}: {
  files: MediaFile[];
  selectedIds: string[];
  onSelectFile: (id: string) => void;
  onToggleSelect: (id: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
      {files.map((file) => {
        const isSelected = selectedIds.includes(file.id);
        return (
          <div
            key={file.id}
            className={`group relative rounded-lg border overflow-hidden cursor-pointer transition-all hover:shadow-md ${
              isSelected ? 'ring-2 ring-primary border-primary' : 'hover:border-primary/30'
            }`}
            onClick={() => onSelectFile(file.id)}
          >
            {/* Checkbox overlay */}
            <div
              className={`absolute top-2 left-2 z-10 ${isSelected ? 'block' : 'hidden group-hover:block'}`}
              onClick={(e) => e.stopPropagation()}
            >
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => onToggleSelect(file.id)}
                className="bg-white/80 backdrop-blur-sm"
              />
            </div>

            {/* Thumbnail */}
            <FileThumbnail file={file} size="large" />

            {/* Info */}
            <div className="p-2 space-y-1">
              <p className="text-xs font-medium truncate" title={file.original_name}>
                {file.original_name}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground">
                  {formatBytes(file.file_size)}
                </span>
                <Badge variant={mimeToVariant(file.mime_type)} className="text-[10px] px-1 py-0 h-4">
                  {mimeToLabel(file.mime_type)}
                </Badge>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ListView({
  files,
  selectedIds,
  onSelectFile,
  onToggleSelect,
  onSelectAll,
}: {
  files: MediaFile[];
  selectedIds: string[];
  onSelectFile: (id: string) => void;
  onToggleSelect: (id: string) => void;
  onSelectAll: (ids: string[]) => void;
}) {
  const allSelected = files.length > 0 && files.every((f) => selectedIds.includes(f.id));

  return (
    <div className="rounded-md border overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50">
            <th className="w-10 px-3 py-2">
              <Checkbox
                checked={allSelected}
                onCheckedChange={() => {
                  if (allSelected) {
                    onSelectAll([]);
                  } else {
                    onSelectAll(files.map((f) => f.id));
                  }
                }}
              />
            </th>
            <th className="w-12 px-2 py-2" />
            <th className="px-3 py-2 text-left font-medium">파일명</th>
            <th className="px-3 py-2 text-left font-medium w-24">유형</th>
            <th className="px-3 py-2 text-right font-medium w-20">크기</th>
            <th className="px-3 py-2 text-left font-medium w-28">등록일</th>
            <th className="px-3 py-2 text-center font-medium w-16">참조</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {files.map((file) => {
            const isSelected = selectedIds.includes(file.id);
            return (
              <tr
                key={file.id}
                className={`cursor-pointer hover:bg-accent/50 transition-colors ${
                  isSelected ? 'bg-accent/30' : ''
                }`}
                onClick={() => onSelectFile(file.id)}
              >
                <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggleSelect(file.id)}
                  />
                </td>
                <td className="px-2 py-2">
                  <FileThumbnail file={file} size="small" />
                </td>
                <td className="px-3 py-2">
                  <span className="truncate block max-w-xs" title={file.original_name}>
                    {file.original_name}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <Badge variant={mimeToVariant(file.mime_type)} className="text-xs">
                    {mimeToLabel(file.mime_type)}
                  </Badge>
                </td>
                <td className="px-3 py-2 text-right text-muted-foreground">
                  {formatBytes(file.file_size)}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {format(new Date(file.created_at), 'yyyy.MM.dd')}
                </td>
                <td className="px-3 py-2 text-center text-muted-foreground">
                  {file.reference_count}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function MediaGrid({
  files,
  viewMode,
  selectedIds,
  onSelectFile,
  onToggleSelect,
  onSelectAll,
  isLoading,
}: MediaGridProps) {
  if (isLoading) {
    return viewMode === 'grid' ? (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="rounded-lg border overflow-hidden">
            <Skeleton className="w-full aspect-square" />
            <div className="p-2 space-y-1">
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    ) : (
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-md" />
        ))}
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
        <Upload className="h-10 w-10 text-muted-foreground mb-3" />
        <p className="text-muted-foreground font-medium">파일이 없습니다</p>
        <p className="text-sm text-muted-foreground mt-1">
          파일을 업로드하여 미디어 라이브러리를 시작하세요.
        </p>
      </div>
    );
  }

  return viewMode === 'grid' ? (
    <GridView
      files={files}
      selectedIds={selectedIds}
      onSelectFile={onSelectFile}
      onToggleSelect={onToggleSelect}
    />
  ) : (
    <ListView
      files={files}
      selectedIds={selectedIds}
      onSelectFile={onSelectFile}
      onToggleSelect={onToggleSelect}
      onSelectAll={onSelectAll}
    />
  );
}
