import Link from "next/link";
import { getNotice } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import SafeHTML from "@/components/ui/SafeHTML";
import NoticeActions from "./NoticeActions";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const notice = await getNotice(id);
  return {
    title: notice.data.title,
    openGraph: {
      title: notice.data.title,
      type: "article",
    },
  };
}

export default async function NoticeDetailPage({ params }: Props) {
  const { id } = await params;
  const notice = await getNotice(id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href="/notices"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        목록으로
      </Link>

      <article>
        <div className="flex items-center gap-2 text-sm mb-2">
          {notice.data.category && <Badge>{notice.data.category}</Badge>}
          {notice.data.is_pinned && <Badge variant="pinned">고정</Badge>}
        </div>

        <h1 className="text-2xl font-bold mb-2">{notice.data.title}</h1>

        <div className="flex items-center justify-between mb-4">
          <time className="text-sm text-muted-foreground">
            {formatDate(notice.created_at)}
          </time>
          <NoticeActions contentId={id} />
        </div>

        <hr className="my-6 border-border" />

        <SafeHTML html={notice.data.content} className="prose max-w-none" />

        {notice.data.attachment && (
          <div className="mt-8 p-4 rounded-xl bg-muted border border-border">
            <p className="text-sm font-medium mb-2">첨부파일</p>
            <a
              href={notice.data.attachment}
              className="text-sm text-primary hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              파일 다운로드
            </a>
          </div>
        )}
      </article>
    </div>
  );
}
