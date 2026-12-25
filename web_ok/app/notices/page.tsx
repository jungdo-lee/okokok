import Link from "next/link";
import { getNotices } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "공지사항",
};

interface Props {
  searchParams: Promise<{ page?: string; category?: string }>;
}

export default async function NoticesPage({ searchParams }: Props) {
  const params = await searchParams;
  const page = Number(params.page) || 1;
  const category = params.category;
  const { data: notices, total_pages } = await getNotices(page, 15, category);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">공지사항</h1>

      <ul className="divide-y divide-border">
        {notices.map((item) => (
          <li key={item.id}>
            <Link
              href={`/notices/${item.id}`}
              className="block py-4 px-2 -mx-2 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                {item.data.is_pinned && <Badge variant="pinned">고정</Badge>}
                {item.data.category && <Badge>{item.data.category}</Badge>}
              </div>
              <h2 className="font-medium">{item.data.title}</h2>
              <time className="text-sm text-muted-foreground">
                {formatDateShort(item.created_at)}
              </time>
            </Link>
          </li>
        ))}
      </ul>

      {notices.length === 0 && (
        <p className="text-center text-muted-foreground py-16">
          등록된 공지사항이 없습니다.
        </p>
      )}

      <Pagination
        currentPage={page}
        totalPages={total_pages}
        basePath="/notices"
        searchParams={category ? { category } : {}}
      />
    </div>
  );
}
