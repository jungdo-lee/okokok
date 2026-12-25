"use client";

export default function ReadIndicator({ isRead }: { isRead: boolean }) {
  if (isRead) return null;
  return (
    <span className="inline-block w-2 h-2 rounded-full bg-primary shrink-0" title="읽지 않음" />
  );
}
