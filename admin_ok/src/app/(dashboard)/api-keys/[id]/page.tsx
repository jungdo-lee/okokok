'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useMenuAccess } from '@/hooks/useMenuAccess';
import { API } from '@/constants';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { toast } from 'sonner';
import { ArrowLeft, Pencil, RotateCw, Trash2, Key, Clock, Globe, Shield } from 'lucide-react';
import ApiKeyEditDialog from '@/components/api-keys/ApiKeyEditDialog';
import ApiKeyRotateDialog from '@/components/api-keys/ApiKeyRotateDialog';
import ApiKeySecretDisplay from '@/components/api-keys/ApiKeySecretDisplay';
import UsageChart from '@/components/api-keys/UsageChart';
import UsageLogsTable from '@/components/api-keys/UsageLogsTable';

interface ApiKeyDetail {
  id: string;
  name: string;
  description: string | null;
  key_prefix: string;
  key_type: 'LIVE' | 'TEST';
  scopes: string[];
  allowed_origins: string[];
  rate_limit_per_minute: number;
  rate_limit_per_day: number;
  is_active: boolean;
  expires_at: string | null;
  last_used_at: string | null;
  total_requests: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  creator?: { name: string };
  recent_logs: { id: number; endpoint: string; method: string; status_code: number; response_time_ms: number; ip_address: string; created_at: string }[];
}

export default function ApiKeyDetailPage() {
  const { hasAccess } = useMenuAccess('/api-keys');
  const params = useParams() as { id: string };
  const router = useRouter();
  const id = params.id;

  const [loading, setLoading] = useState(true);
  const [apiKey, setApiKey] = useState<ApiKeyDetail | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [secretKey, setSecretKey] = useState('');
  const [secretOpen, setSecretOpen] = useState(false);
  const [usageStats, setUsageStats] = useState<{ requests_by_day: { date: string; count: number; errors: number }[] }>({ requests_by_day: [] });

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API.API_KEYS}/${id}`);
      const json = await res.json();
      if (json.success) {
        setApiKey(json.data);
      } else {
        toast.error(json.error);
      }
    } catch {
      toast.error('API Key 정보를 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchUsageStats = useCallback(async () => {
    try {
      const res = await fetch(`${API.API_KEYS}/stats?days=30`);
      const json = await res.json();
      if (json.success) {
        setUsageStats(json.data);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (hasAccess) {
      fetchDetail();
      fetchUsageStats();
    }
  }, [hasAccess, fetchDetail, fetchUsageStats]);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await fetch(`${API.API_KEYS}/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        toast.success('API Key가 삭제되었습니다.');
        router.push('/api-keys');
      } else {
        toast.error(json.error);
      }
    } catch {
      toast.error('삭제에 실패했습니다.');
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  const handleRotated = (data: { full_key: string }) => {
    setRotateOpen(false);
    setSecretKey(data.full_key);
    setSecretOpen(true);
    fetchDetail();
  };

  if (!hasAccess) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold">접근 권한이 없습니다.</h2>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!apiKey) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold">API Key를 찾을 수 없습니다.</h2>
          <Button className="mt-4" onClick={() => router.push('/api-keys')}>목록으로</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/api-keys')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{apiKey.name}</h1>
              <Badge variant={apiKey.key_type === 'LIVE' ? 'default' : 'secondary'}>
                {apiKey.key_type}
              </Badge>
              <Badge variant={apiKey.is_active ? 'default' : 'destructive'}>
                {apiKey.is_active ? '활성' : '비활성'}
              </Badge>
            </div>
            {apiKey.description && (
              <p className="text-sm text-muted-foreground mt-1">{apiKey.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            편집
          </Button>
          <Button variant="outline" onClick={() => setRotateOpen(true)}>
            <RotateCw className="mr-2 h-4 w-4" />
            재발급
          </Button>
          <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="mr-2 h-4 w-4" />
            삭제
          </Button>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Key className="h-4 w-4" /> 키 접두사
            </div>
            <code className="text-sm font-mono bg-muted px-2 py-1 rounded">{apiKey.key_prefix}...</code>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Shield className="h-4 w-4" /> Rate Limit
            </div>
            <p className="text-sm font-medium">{apiKey.rate_limit_per_minute}/분, {apiKey.rate_limit_per_day.toLocaleString()}/일</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Clock className="h-4 w-4" /> 마지막 사용
            </div>
            <p className="text-sm font-medium">
              {apiKey.last_used_at ? new Date(apiKey.last_used_at).toLocaleString('ko-KR') : '사용 기록 없음'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <Globe className="h-4 w-4" /> 총 요청 수
            </div>
            <p className="text-2xl font-bold">{apiKey.total_requests.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {/* Scopes & Origins */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">허용 Scopes</CardTitle>
          </CardHeader>
          <CardContent>
            {apiKey.scopes.length === 0 ? (
              <p className="text-sm text-muted-foreground">전체 컨텐츠 유형 접근 가능</p>
            ) : (
              <div className="flex flex-wrap gap-1">
                {apiKey.scopes.map(s => (
                  <Badge key={s} variant="outline">{s}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">허용 Origins</CardTitle>
          </CardHeader>
          <CardContent>
            {apiKey.allowed_origins.length === 0 ? (
              <p className="text-sm text-muted-foreground">모든 Origin 허용</p>
            ) : (
              <div className="flex flex-wrap gap-1">
                {apiKey.allowed_origins.map(o => (
                  <Badge key={o} variant="outline">{o}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Usage Chart */}
      <Card>
        <CardHeader>
          <CardTitle>일별 사용량 (최근 30일)</CardTitle>
        </CardHeader>
        <CardContent>
          <UsageChart data={usageStats.requests_by_day || []} />
        </CardContent>
      </Card>

      {/* Usage Logs */}
      <Card>
        <CardHeader>
          <CardTitle>사용 로그</CardTitle>
        </CardHeader>
        <CardContent>
          <UsageLogsTable apiKeyId={id} />
        </CardContent>
      </Card>

      {/* Dialogs */}
      <ApiKeyEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        apiKey={apiKey}
        onUpdated={() => { setEditOpen(false); fetchDetail(); }}
      />

      <ApiKeyRotateDialog
        open={rotateOpen}
        onOpenChange={setRotateOpen}
        apiKeyId={id}
        apiKeyName={apiKey.name}
        onRotated={handleRotated}
      />

      <ApiKeySecretDisplay
        open={secretOpen}
        onOpenChange={setSecretOpen}
        fullKey={secretKey}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>API Key 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{apiKey.name}&quot; API Key를 삭제하시겠습니까? 이 작업은 되돌릴 수 없으며, 이 키를 사용하는 모든 클라이언트의 접근이 즉시 차단됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? '삭제 중...' : '삭제'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
