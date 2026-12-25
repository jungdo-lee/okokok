"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import SearchResults from "@/components/search/SearchResults";
import Pagination from "@/components/ui/Pagination";
import { cn } from "@/lib/utils";
import type { SearchResult } from "@/lib/types";

const API_BASE =
  process.env.NEXT_PUBLIC_ADMIN_OK_API_BASE_URL ||
  "http://localhost:3000/api/public/v1";
const API_KEY = process.env.NEXT_PUBLIC_ADMIN_OK_API_KEY!;

const TYPE_TABS = [
  { label: "전체", value: "" },
  { label: "공지사항", value: "notice" },
  { label: "FAQ", value: "faq" },
  { label: "이벤트", value: "event" },
];

export default function SearchClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQ = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQ);
  const [activeType, setActiveType] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);

  const doSearch = useCallback(async (q: string, type: string, p: number) => {
    if (q.trim().length < 2) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ q, page: String(p), limit: "20" });
      if (type) params.set("type", type);
      const res = await fetch(`${API_BASE}/search?${params.toString()}`, {
        headers: { "X-Api-Key": API_KEY },
      });
      const json = await res.json();
      if (json.success) {
        setResults(json.data.data);
        setTotal(json.data.total);
        setPage(json.data.page);
        setTotalPages(json.data.total_pages);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (initialQ) doSearch(initialQ, activeType, 1);
  }, [initialQ, activeType, doSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      doSearch(query.trim(), activeType, 1);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="relative mb-6">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="검색어를 입력하세요..." className="w-full pl-10 pr-4 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
      </form>

      <div className="flex flex-wrap gap-2 mb-6">
        {TYPE_TABS.map((tab) => (
          <button key={tab.value} onClick={() => { setActiveType(tab.value); if (query.trim().length >= 2) doSearch(query.trim(), tab.value, 1); }} className={cn("px-3 py-1.5 rounded-full text-sm font-medium transition-colors", activeType === tab.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}>
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center py-16 text-muted-foreground">검색 중...</p>
      ) : (
        <>
          {total > 0 && <p className="text-sm text-muted-foreground mb-4">총 {total}개의 결과</p>}
          <SearchResults results={results} />
          {totalPages > 1 && (
            <div className="mt-8">
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={(p) => doSearch(query.trim(), activeType, p)} />
            </div>
          )}
        </>
      )}
    </>
  );
}
