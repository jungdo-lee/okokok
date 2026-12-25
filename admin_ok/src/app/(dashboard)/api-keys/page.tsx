'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { API } from '@/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Plus, Search, Key, RefreshCw } from 'lucide-react';
import ApiKeyCreateDialog from '@/components/api-keys/ApiKeyCreateDialog';
import ApiKeySecretDisplay from '@/components/api-keys/ApiKeySecretDisplay';

interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  key_type: 'LIVE' | 'TEST';
  scopes: string[];
  rate_limit_per_minute: number;
  rate_limit_per_day: number;
  is_active: boolean;
  last_used_at: string | null;
  total_requests: number;
  created_at: string;
  creator?: { name: string };
}

export default function ApiKeysPage() {
  const { hasAccess } = useMenuAccess('/api-keys');
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ApiKeyItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [keyTypeFilter, setKeyTypeFilter] = useState<string>('all');
  const [isActiveFilter, setIsActiveFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [secretKey, setSecretKey] = useState('');
  const [secretOpen, setSecretOpen] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const fetchKeys = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      if (keyTypeFilter !== 'all') params.set('key_type', keyTypeFilter);
      if (isActiveFilter !== 'all') params.set('is_active', isActiveFilter);

      const res = await fetch(`${API.API_KEYS}?${params}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data.data);
        setTotal(json.data.total);
      }
    } catch {
      toast.error('API Key 목록을 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, [page, search, keyTypeFilter, isActiveFilter]);

  useEffect(() => {
    if (hasAccess) fetchKeys();
  }, [hasAccess, fetchKeys]);

  const handleToggle = async (id: string) => {
    try {
      setTogglingId(id);
      const res = await fetch(`${API.API_KEYS}/${id}/toggle`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setData(prev => prev.map(k => k.id === id ? { ...k, is_active: json.data.is_active } : k));
        toast.success(json.data.is_active ? '활성화되었습니다.' : '비활성화되었습니다.');
      } else {
        toast.error(json.error);
      }
    } catch {
      toast.error('상태 변경에 실패했습니다.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreated = (created: { full_key: string }) => {
    setCreateOpen(false);
    setSecretKey(created.full_key);
    setSecretOpen(true);
    fetchKeys();
  };

  if (!hasAccess) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold">접근 권한이 없습니다.</h2>
          <p className="mt-2 text-muted-foreground">이 메뉴에 대한 접근 권한이 부여되지 않았습니다. 권한 관리에서 설정해주세요.</p>
        </div>
      </div>
    );
  }

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">API Key 관리</h1>
          <p className="text-muted-foreground">외부 클라이언트를 위한 API Key를 관리합니다.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          API Key 생성
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="이름으로 검색..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-10"
              />
            </div>
            <Select value={keyTypeFilter} onValueChange={(v) => { setKeyTypeFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="키 유형" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="LIVE">LIVE</SelectItem>
                <SelectItem value="TEST">TEST</SelectItem>
              </SelectContent>
            </Select>
            <Select value={isActiveFilter} onValueChange={(v) => { setIsActiveFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="상태" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="true">활성</SelectItem>
                <SelectItem value="false">비활성</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={fetchKeys}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            API Keys ({total})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Key className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>등록된 API Key가 없습니다.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>이름</TableHead>
                  <TableHead>키 접두사</TableHead>
                  <TableHead>유형</TableHead>
                  <TableHead>Scopes</TableHead>
                  <TableHead>Rate Limit</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>마지막 사용</TableHead>
                  <TableHead>총 요청</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((key) => (
                  <TableRow
                    key={key.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => router.push(`/api-keys/${key.id}`)}
                  >
                    <TableCell className="font-medium">{key.name}</TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{key.key_prefix}...</code>
                    </TableCell>
                    <TableCell>
                      <Badge variant={key.key_type === 'LIVE' ? 'default' : 'secondary'}>
                        {key.key_type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {key.scopes.length === 0 ? (
                        <span className="text-xs text-muted-foreground">전체</span>
                      ) : (
                        <span className="text-xs">{key.scopes.length}개</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {key.rate_limit_per_minute}/분, {key.rate_limit_per_day.toLocaleString()}/일
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Switch
                        checked={key.is_active}
                        onCheckedChange={() => handleToggle(key.id)}
                        disabled={togglingId === key.id}
                      />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {key.last_used_at
                        ? new Date(key.last_used_at).toLocaleDateString('ko-KR')
                        : '-'}
                    </TableCell>
                    <TableCell>{key.total_requests.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                {total}개 중 {(page - 1) * 20 + 1}-{Math.min(page * 20, total)}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  이전
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  다음
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ApiKeyCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />

      <ApiKeySecretDisplay
        open={secretOpen}
        onOpenChange={setSecretOpen}
        fullKey={secretKey}
      />
    </div>
  );
}
