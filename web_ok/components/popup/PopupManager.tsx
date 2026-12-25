"use client";

import { useState, useEffect } from "react";
import type { ContentItem, PopupData } from "@/lib/types";
import SafeHTML from "@/components/ui/SafeHTML";

interface PopupManagerProps {
  popups: ContentItem<PopupData>[];
}

export default function PopupManager({ popups }: PopupManagerProps) {
  const [visible, setVisible] = useState<ContentItem<PopupData>[]>([]);

  useEffect(() => {
    const now = new Date().toDateString();
    const filtered = popups.filter((p) => {
      const dismissed = localStorage.getItem(`popup_dismissed_${p.id}`);
      return dismissed !== now;
    });
    setVisible(filtered);
  }, [popups]);

  function dismiss(id: string) {
    setVisible((prev) => prev.filter((p) => p.id !== id));
  }

  function dismissToday(id: string) {
    localStorage.setItem(`popup_dismissed_${id}`, new Date().toDateString());
    dismiss(id);
  }

  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((popup) => (
        <div
          key={popup.id}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => dismiss(popup.id)}
          />

          {/* Modal */}
          <div
            className="relative bg-background rounded-2xl shadow-2xl overflow-hidden max-w-md w-full"
            style={{
              maxWidth: popup.data.width ? `${popup.data.width}px` : undefined,
            }}
          >
            {/* Close */}
            <button
              onClick={() => dismiss(popup.id)}
              className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors"
              aria-label="팝업 닫기"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18" /><path d="m6 6 12 12" />
              </svg>
            </button>

            {/* Content */}
            {popup.data.popup_type === "이미지" && popup.data.image ? (
              popup.data.link_url ? (
                <a href={popup.data.link_url} target="_blank" rel="noopener noreferrer">
                  <img
                    src={popup.data.image}
                    alt={popup.data.title}
                    className="w-full h-auto"
                  />
                </a>
              ) : (
                <img
                  src={popup.data.image}
                  alt={popup.data.title}
                  className="w-full h-auto"
                />
              )
            ) : (
              <div className="p-6">
                <h3 className="text-lg font-bold mb-3">{popup.data.title}</h3>
                {popup.data.content && (
                  <SafeHTML html={popup.data.content} className="prose text-sm" />
                )}
                {popup.data.link_url && popup.data.cta_text && (
                  <a
                    href={popup.data.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-block px-6 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    {popup.data.cta_text}
                  </a>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border px-4 py-3">
              <button
                onClick={() => dismissToday(popup.id)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                오늘 하루 안 보기
              </button>
              <button
                onClick={() => dismiss(popup.id)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
