"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { ContentItem, BannerData } from "@/lib/types";

interface BannerSliderProps {
  banners: ContentItem<BannerData>[];
}

export default function BannerSlider({ banners }: BannerSliderProps) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % banners.length);
  }, [banners.length]);

  const prev = useCallback(() => {
    setCurrent((prev) => (prev - 1 + banners.length) % banners.length);
  }, [banners.length]);

  useEffect(() => {
    if (banners.length <= 1 || paused) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [banners.length, paused, next]);

  if (banners.length === 0) return null;

  const banner = banners[current];

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      diff > 0 ? next() : prev();
    }
  }

  const Wrapper = banner.data.link_url ? "a" : "div";
  const wrapperProps = banner.data.link_url
    ? {
        href: banner.data.link_url,
        target: banner.data.link_target === "새 탭" ? "_blank" as const : "_self" as const,
        rel: banner.data.link_target === "새 탭" ? "noopener noreferrer" : undefined,
      }
    : {};

  return (
    <div
      className="relative overflow-hidden rounded-2xl bg-muted"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <Wrapper {...wrapperProps} className="block">
        {/* Desktop image */}
        {banner.data.image_desktop && (
          <img
            src={banner.data.image_desktop}
            alt={banner.data.alt_text || banner.data.title}
            className="hidden md:block w-full h-auto aspect-[21/9] object-cover"
          />
        )}
        {/* Mobile image */}
        <img
          src={banner.data.image_mobile || banner.data.image_desktop}
          alt={banner.data.alt_text || banner.data.title}
          className="md:hidden w-full h-auto aspect-[16/9] object-cover"
        />
      </Wrapper>

      {/* Indicators */}
      {banners.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {banners.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                i === current
                  ? "bg-white scale-110"
                  : "bg-white/50 hover:bg-white/70"
              }`}
              aria-label={`배너 ${i + 1}로 이동`}
            />
          ))}
        </div>
      )}

      {/* Arrow buttons (desktop) */}
      {banners.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 hidden md:flex w-10 h-10 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors"
            aria-label="이전 배너"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:flex w-10 h-10 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors"
            aria-label="다음 배너"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        </>
      )}
    </div>
  );
}
