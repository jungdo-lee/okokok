"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { getRecents, getSubscriberId } from "@/lib/subscriber";
import { formatDate } from "@/lib/utils";

interface RecentEntry {
  content_id: string;
  content_type_code: string;
  last_viewed_at: string;
  view_count: number;
  content: { id: string; data: Record<string, any>; status: string };
}

export default function RecentsClient() {
  const [items, setItems] = useState<RecentEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchRecents = useCallback(async (p: number) => {
    const sid = getSubscriberId();
    if (!sid) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await getRecents(p);
      if (res.success) {
        setItems(res.data.data);
        setTotal(res.data.total);
        setPage(res.data.page);
        setTotalPages(res.data.total_pages);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { fetchRecents(1); }, [fetchRecents]);

  if (loading) return <p className="text-center py-16 text-muted-foreground">로딩 중...</p>;

  if (items.length === 0) {
    return <p className="text-center py-16 text-muted-foreground">최근 본 글이 없습니다.</p>;
  }

  return (
    <>
      <div className="space-y-3">
        {items.map((item) => (
          <Link key={item.content_id} href={item.content_type_code === "notice" ? `/notices/${item.content_id}` : "#"} className="block p-4 border border-border rounded-xl hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <Badge>{item.content_type_code}</Badge>
              <span className="text-xs text-muted-foreground">조회 {item.view_count}회</span>
            </div>
            <h3 className="font-semibold text-sm">{item.content?.data?.title || item.content?.data?.question || "제목 없음"}</h3>
            <time className="text-xs text-muted-foreground">{formatDate(item.last_viewed_at)}</time>
          </Link>
        ))}
      </div>
      {totalPages > 1 && <div className="mt-8"><Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchRecents} /></div>}
    </>
  );
}
