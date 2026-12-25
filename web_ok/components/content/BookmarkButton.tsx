"use client";

import { useState, useEffect } from "react";
import { toggleBookmark, getContentStates } from "@/lib/subscriber";

interface BookmarkButtonProps {
  contentId: string;
  contentTypeCode: string;
}

export default function BookmarkButton({ contentId, contentTypeCode }: BookmarkButtonProps) {
  const [bookmarked, setBookmarked] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getContentStates([contentId]).then((res) => {
      if (res.success && res.data.states[contentId]) {
        setBookmarked(res.data.states[contentId].is_bookmarked);
      }
    }).catch(() => {});
  }, [contentId]);

  const handleToggle = async () => {
    setLoading(true);
    const newState = !bookmarked;
    setBookmarked(newState); // optimistic update
    try {
      const res = await toggleBookmark(contentId, contentTypeCode, newState);
      if (!res.success) setBookmarked(!newState); // rollback
    } catch {
      setBookmarked(!newState); // rollback
    }
    setLoading(false);
  };

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
      aria-label={bookmarked ? "북마크 해제" : "북마크 추가"}
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill={bookmarked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
      </svg>
      {bookmarked ? "북마크됨" : "북마크"}
    </button>
  );
}
