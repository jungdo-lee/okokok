"use client";

import { useEffect, useRef } from "react";
import BookmarkButton from "@/components/content/BookmarkButton";
import { recordView, markAsRead } from "@/lib/subscriber";

export default function NoticeActions({ contentId }: { contentId: string }) {
  const viewRecorded = useRef(false);

  useEffect(() => {
    if (viewRecorded.current) return;
    viewRecorded.current = true;
    recordView(contentId, "notice").catch(() => {});
    const timer = setTimeout(() => {
      markAsRead(contentId, "notice").catch(() => {});
    }, 5000);
    return () => clearTimeout(timer);
  }, [contentId]);

  return <BookmarkButton contentId={contentId} contentTypeCode="notice" />;
}
