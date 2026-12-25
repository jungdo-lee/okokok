"use client";

import Link from "next/link";
import Badge from "@/components/ui/Badge";
import type { SearchResult } from "@/lib/types";
import { formatDate } from "@/lib/utils";

function getDetailUrl(r: SearchResult): string {
  switch (r.content_type_code) {
    case "notice": return `/notices/${r.content_id}`;
    case "faq": return "/faq";
    case "event": return "/events";
    default: return `/notices/${r.content_id}`;
  }
}

export default function SearchResults({ results }: { results: SearchResult[] }) {
  if (results.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">검색 결과가 없습니다.</p>
        <Link href="/faq" className="text-sm text-primary hover:underline mt-2 inline-block">FAQ 바로가기</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {results.map((r) => (
        <Link key={r.content_id} href={getDetailUrl(r)} className="block p-4 border border-border rounded-xl hover:bg-muted/50 transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <Badge>{r.content_type_code}</Badge>
            {r.category && <Badge variant="default">{r.category}</Badge>}
          </div>
          <h3 className="font-semibold text-sm mb-1">{r.title}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2" dangerouslySetInnerHTML={{ __html: r.snippet }} />
          {r.published_at && <time className="text-xs text-muted-foreground mt-1 block">{formatDate(r.published_at)}</time>}
        </Link>
      ))}
    </div>
  );
}
