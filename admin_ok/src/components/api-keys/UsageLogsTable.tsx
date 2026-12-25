'use client';

import { useEffect, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { API } from '@/constants';

interface UsageLog {
  id: number;
  endpoint: string;
  method: string;
  status_code: number;
  response_time_ms: number;
  ip_address: string;
  created_at: string;
}

interface UsageLogsTableProps {
  apiKeyId: string;
}

export default function UsageLogsTable({ apiKeyId }: UsageLogsTableProps) {
  const [logs, setLogs] = useState<UsageLog[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const limit = 20;

  useEffect(() => {
    async function fetchLogs() {
      try {
        setLoading(true);
        const res = await fetch(`${API.API_KEYS}/${apiKeyId}/usage?page=${page}&limit=${limit}`);
        const json = await res.json();

        if (json.success) {
          setLogs(json.data.data || []);
          setTotal(json.data.total || 0);
          setTotalPages(json.data.total_pages || 1);
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }

    fetchLogs();
  }, [apiKeyId, page]);

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>사용 로그가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>시간</TableHead>
            <TableHead>엔드포인트</TableHead>
            <TableHead className="w-20">메서드</TableHead>
            <TableHead className="w-24">상태</TableHead>
            <TableHead className="w-28 text-right">응답 시간</TableHead>
            <TableHead className="w-32">IP</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id}>
              <TableCell className="text-xs text-muted-foreground">
                {new Date(log.created_at).toLocaleString('ko-KR')}
              </TableCell>
              <TableCell className="font-mono text-xs">{log.endpoint}</TableCell>
              <TableCell>
                <Badge variant="outline" className="font-mono text-xs">{log.method}</Badge>
              </TableCell>
              <TableCell>
                <Badge variant={getStatusVariant(log.status_code)}>{log.status_code}</Badge>
              </TableCell>
              <TableCell className="text-right text-xs">
                {log.response_time_ms}ms
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {log.ip_address}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {total}개 중 {(page - 1) * limit + 1}-{Math.min(page * limit, total)}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              이전
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              다음
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function getStatusVariant(code: number): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (code >= 200 && code < 300) return 'default';
  if (code >= 400 && code < 500) return 'secondary';
  if (code >= 500) return 'destructive';
  return 'outline';
}
