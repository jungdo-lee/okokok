"use client";

import { useEffect, useState, useRef } from "react";

const THEMES = [
  { id: "light", label: "라이트", colors: ["#ffffff", "#2563eb", "#f3f4f6"] },
  { id: "dark", label: "다크", colors: ["#0f172a", "#3b82f6", "#1e293b"] },
  { id: "ocean", label: "오션", colors: ["#0a192f", "#64ffda", "#112240"] },
  { id: "rose", label: "로즈", colors: ["#fff5f7", "#e91e63", "#ffe4ea"] },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];

const THEME_CLASSES: ThemeId[] = ["dark", "ocean", "rose"];

function applyTheme(id: ThemeId) {
  const cl = document.documentElement.classList;
  THEME_CLASSES.forEach((c) => cl.remove(c));
  if (id !== "light") cl.add(id);
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeId>("light");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem("theme") as ThemeId | null;
    if (stored && THEMES.some((t) => t.id === stored)) {
      setTheme(stored);
      applyTheme(stored);
    } else {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      const defaultTheme: ThemeId = prefersDark ? "dark" : "light";
      setTheme(defaultTheme);
      applyTheme(defaultTheme);
    }
  }, []);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function select(id: ThemeId) {
    setTheme(id);
    applyTheme(id);
    localStorage.setItem("theme", id);
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-2 rounded-lg hover:bg-muted transition-colors"
        aria-label="테마 변경"
        aria-expanded={open}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="13.5" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="17.5" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="8.5" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="6.5" cy="12.5" r="1.5" fill="currentColor" stroke="none" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-44 rounded-xl border border-border bg-background shadow-lg py-1 z-50 animate-fade-in">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => select(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-muted ${
                theme === t.id
                  ? "text-primary font-semibold"
                  : "text-foreground"
              }`}
            >
              <span className="flex gap-0.5">
                {t.colors.map((c, i) => (
                  <span
                    key={i}
                    className="w-3.5 h-3.5 rounded-full border border-border/60"
                    style={{ background: c }}
                  />
                ))}
              </span>
              <span>{t.label}</span>
              {theme === t.id && (
                <svg
                  className="ml-auto shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
