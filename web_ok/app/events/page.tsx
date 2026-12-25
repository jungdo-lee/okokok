import Link from "next/link";
import { getEvents } from "@/lib/api";
import { getEventStatus, getEventStatusLabel } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "이벤트",
};

interface Props {
  searchParams: Promise<{ page?: string }>;
}

export default async function EventsPage({ searchParams }: Props) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const { data: events, total_pages } = await getEvents(page);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">이벤트</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((item) => {
          const status = getEventStatus(item.data.start_date, item.data.end_date);
          return (
            <Link
              key={item.id}
              href={item.data.target_url || "#"}
              className="group block rounded-xl border border-border overflow-hidden hover:shadow-lg transition-shadow"
            >
              {item.data.thumbnail ? (
                <div className="aspect-[16/9] overflow-hidden bg-muted">
                  <img
                    src={item.data.thumbnail}
                    alt={item.data.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              ) : (
                <div className="aspect-[16/9] bg-muted flex items-center justify-center text-muted-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>
                  </svg>
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant={status}>
                    {getEventStatusLabel(status)}
                  </Badge>
                  {item.data.event_type && (
                    <Badge>{item.data.event_type}</Badge>
                  )}
                </div>
                <h3 className="font-semibold text-sm line-clamp-2 mb-2">
                  {item.data.title}
                </h3>
                {item.data.tags && item.data.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.data.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs text-muted-foreground"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {events.length === 0 && (
        <p className="text-center text-muted-foreground py-16">
          등록된 이벤트가 없습니다.
        </p>
      )}

      <Pagination currentPage={page} totalPages={total_pages} basePath="/events" />
    </div>
  );
}
