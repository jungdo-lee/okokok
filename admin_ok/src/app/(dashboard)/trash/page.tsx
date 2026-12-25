'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import { API, CONTENT_STATUS_LABELS } from '@/constants';
import { usePermission } from '@/hooks/usePermission';
import { formatDistanceToNow } from '@/lib/date-utils';
import type { TrashedContent, TrashedMedia, TrashCount } from '@/types/trash';

export default function TrashPage() {
  const { isSuperAdmin } = usePermission();
  const [tab, setTab] = useState('contents');
  const [contents, setContents] = useState<TrashedContent[]>([]);
  const [media, setMedia] = useState<TrashedMedia[]>([]);
  const [counts, setCounts] = useState<TrashCount>({ contents: 0, media: 0 });
  const [_loading, setLoading] = useState(false);

  const fetchCounts = useCallback(async () => {
    try {
      const res = await fetch(API.TRASH.COUNT);
      const json = await res.json();
      if (json.success) setCounts(json.data);
    } catch {}
  }, []);

  const fetchContents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API.TRASH.CONTENTS}?limit=50`);
      const json = await res.json();
      if (json.success) setContents(json.data.data);
    } catch {} finally { setLoading(false); }
  }, []);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API.TRASH.MEDIA}?limit=50`);
      const json = await res.json();
      if (json.success) setMedia(json.data.data);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCounts(); }, [fetchCounts]);
  useEffect(() => {
    if (tab === 'contents') fetchContents();
    else fetchMedia();
  }, [tab, fetchContents, fetchMedia]);

  const restoreContent = async (id: string) => {
    const res = await fetch(`${API.TRASH.CONTENTS}/${id}/restore`, { method: 'POST' });
    if ((await res.json()).success) { fetchContents(); fetchCounts(); }
  };

  const permanentDeleteContent = async (id: string) => {
    const res = await fetch(`${API.TRASH.CONTENTS}/${id}`, { method: 'DELETE' });
    if ((await res.json()).success) { fetchContents(); fetchCounts(); }
  };

  const restoreMedia = async (id: string) => {
    const res = await fetch(`${API.TRASH.MEDIA}/${id}/restore`, { method: 'POST' });
    if ((await res.json()).success) { fetchMedia(); fetchCounts(); }
  };

  const permanentDeleteMedia = async (id: string) => {
    const res = await fetch(`${API.TRASH.MEDIA}/${id}`, { method: 'DELETE' });
    if ((await res.json()).success) { fetchMedia(); fetchCounts(); }
  };

  const emptyTrash = async () => {
    const res = await fetch(API.TRASH.EMPTY, { method: 'DELETE' });
    if ((await res.json()).success) {
      fetchContents(); fetchMedia(); fetchCounts();
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Trash2 className="h-6 w-6" />
          <h1 className="text-2xl font-bold">휴지통</h1>
          <Badge variant="secondary">{counts.contents + counts.media}건</Badge>
        </div>
        {isSuperAdmin && counts.contents + counts.media > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <Trash2 className="h-4 w-4 mr-1" />
                휴지통 비우기
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>휴지통 비우기</AlertDialogTitle>
                <AlertDialogDescription>
                  모든 항목이 영구 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>취소</AlertDialogCancel>
                <AlertDialogAction onClick={emptyTrash} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  영구 삭제
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="contents">컨텐츠 ({counts.contents})</TabsTrigger>
          <TabsTrigger value="media">미디어 ({counts.media})</TabsTrigger>
        </TabsList>

        <TabsContent value="contents">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>제목</TableHead>
                    <TableHead>유형</TableHead>
                    <TableHead>삭제 전 상태</TableHead>
                    <TableHead>삭제자</TableHead>
                    <TableHead>삭제일</TableHead>
                    <TableHead className="text-right">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contents.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        삭제된 컨텐츠가 없습니다
                      </TableCell>
                    </TableRow>
                  ) : (
                    contents.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{String((c.data as Record<string, unknown>)?.title || '(제목 없음)')}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{String((c.content_type as Record<string, unknown>)?.name || '-')}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{CONTENT_STATUS_LABELS[c.previous_status] || c.previous_status}</Badge>
                        </TableCell>
                        <TableCell>{String((c.deleter as Record<string, unknown>)?.name || '-')}</TableCell>
                        <TableCell>{c.deleted_at ? formatDistanceToNow(c.deleted_at) : '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            <Button variant="outline" size="sm" onClick={() => restoreContent(c.id)}>
                              <RotateCcw className="h-3.5 w-3.5 mr-1" />
                              복원
                            </Button>
                            {isSuperAdmin && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="destructive" size="sm">
                                    <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                                    영구 삭제
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>영구 삭제</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      이 컨텐츠를 영구 삭제합니다. 되돌릴 수 없습니다.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>취소</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => permanentDeleteContent(c.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                      영구 삭제
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="media">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>파일명</TableHead>
                    <TableHead>크기</TableHead>
                    <TableHead>폴더</TableHead>
                    <TableHead>삭제자</TableHead>
                    <TableHead>삭제일</TableHead>
                    <TableHead className="text-right">작업</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {media.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        삭제된 미디어가 없습니다
                      </TableCell>
                    </TableRow>
                  ) : (
                    media.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.original_name}</TableCell>
                        <TableCell>{formatSize(m.file_size)}</TableCell>
                        <TableCell>{String((m.folder as Record<string, unknown>)?.name || '-')}</TableCell>
                        <TableCell>{String((m.deleter as Record<string, unknown>)?.name || '-')}</TableCell>
                        <TableCell>{m.deleted_at ? formatDistanceToNow(m.deleted_at) : '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            <Button variant="outline" size="sm" onClick={() => restoreMedia(m.id)}>
                              <RotateCcw className="h-3.5 w-3.5 mr-1" />
                              복원
                            </Button>
                            {isSuperAdmin && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="destructive" size="sm">
                                    <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                                    영구 삭제
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>영구 삭제</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      이 파일을 영구 삭제합니다. 되돌릴 수 없습니다.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>취소</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => permanentDeleteMedia(m.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                      영구 삭제
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
