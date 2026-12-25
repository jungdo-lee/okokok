"use client";

import { useState, useEffect } from "react";
import type { ContentItem, SplashData } from "@/lib/types";

interface SplashScreenProps {
  splash: ContentItem<SplashData> | null;
}

export default function SplashScreen({ splash }: SplashScreenProps) {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  const duration = (splash?.data.display_duration ?? 2) * 1000;
  const isSkippable = splash?.data.is_skippable ?? true;

  useEffect(() => {
    if (!splash) {
      setVisible(false);
      return;
    }

    const seen = sessionStorage.getItem("splash_seen");
    if (seen) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setFadeOut(true);
    }, duration);

    return () => clearTimeout(timer);
  }, [splash, duration]);

  useEffect(() => {
    if (!fadeOut) return;

    const timer = setTimeout(() => {
      setVisible(false);
      sessionStorage.setItem("splash_seen", "1");
    }, 500);

    return () => clearTimeout(timer);
  }, [fadeOut]);

  function handleSkip() {
    if (!isSkippable) return;
    setFadeOut(true);
  }

  if (!visible || !splash) return null;

  const content = (
    <div
      className={`fixed inset-0 z-[200] flex items-center justify-center bg-black transition-opacity duration-500 ${
        fadeOut ? "opacity-0" : "opacity-100"
      }`}
      onClick={isSkippable ? handleSkip : undefined}
      role={isSkippable ? "button" : undefined}
      tabIndex={isSkippable ? 0 : undefined}
      aria-label={isSkippable ? "스플래시 건너뛰기" : undefined}
    >
      <img
        src={splash.data.image}
        alt={splash.data.title}
        className="max-w-full max-h-full object-contain"
      />

      {isSkippable && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="absolute top-6 right-6 px-4 py-2 text-sm text-white/80 bg-white/10 backdrop-blur rounded-full hover:bg-white/20 transition-colors"
        >
          건너뛰기
        </button>
      )}
    </div>
  );

  if (splash.data.link_url) {
    return (
      <a href={splash.data.link_url} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }

  return content;
}
