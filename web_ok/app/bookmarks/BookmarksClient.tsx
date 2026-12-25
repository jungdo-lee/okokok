"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { getBookmarks, getSubscriberId } from "@/lib/subscriber";
import { formatDate } from "@/lib/utils";

interface BookmarkEntry {
  content_id: string;
  content_type_code: string;
  bookmarked_at: string;
  content: { id: string; data: Record<string, any>; status: string };
}

export default function BookmarksClient() {
  const [items, setItems] = useState<BookmarkEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchBookmarks = useCallback(async (p: number) => {
    const sid = getSubscriberId();
    if (!sid) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await getBookmarks(p);
      if (res.success) {
        setItems(res.data.data);
        setTotal(res.data.total);
        setPage(res.data.page);
        setTotalPages(res.data.total_pages);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { fetchBookmarks(1); }, [fetchBookmarks]);

  if (loading) return <p className="text-center py-16 text-muted-foreground">로딩 중...</p>;

  if (items.length === 0) {
    return <p className="text-center py-16 text-muted-foreground">북마크한 글이 없습니다.</p>;
  }

  return (
    <>
      <div className="space-y-3">
        {items.map((item) => (
          <Link key={item.content_id} href={item.content_type_code === "notice" ? `/notices/${item.content_id}` : "#"} className="block p-4 border border-border rounded-xl hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <Badge>{item.content_type_code}</Badge>
            </div>
            <h3 className="font-semibold text-sm">{item.content?.data?.title || item.content?.data?.question || "제목 없음"}</h3>
            <time className="text-xs text-muted-foreground">{formatDate(item.bookmarked_at)}</time>
          </Link>
        ))}
      </div>
      {totalPages > 1 && <div className="mt-8"><Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchBookmarks} /></div>}
    </>
  );
}
