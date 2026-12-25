"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Build the full API URL for client-side calls
const API_BASE =
  process.env.NEXT_PUBLIC_ADMIN_OK_API_BASE_URL ||
  "http://localhost:3000/api/public/v1";
const API_KEY = process.env.NEXT_PUBLIC_ADMIN_OK_API_KEY!;

interface Suggestion {
  title: string;
  content_type_code: string;
  content_id: string;
}

function getContentUrl(s: Suggestion): string {
  switch (s.content_type_code) {
    case "notice": return `/notices/${s.content_id}`;
    case "faq": return "/faq";
    case "event": return "/events";
    default: return `/search?q=${encodeURIComponent(s.title)}`;
  }
}

export default function SearchBar() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const debounceRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (open && inputRef.current) inputRef.current.focus();
  }, [open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSuggestions([]);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/search/suggest?q=${encodeURIComponent(value)}&limit=5`, {
          headers: { "X-Api-Key": API_KEY },
        });
        const json = await res.json();
        if (json.success) setSuggestions(json.data.suggestions);
      } catch { /* ignore */ }
      setLoading(false);
    }, 300);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      setOpen(false);
      setSuggestions([]);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="p-2 rounded-lg hover:bg-muted transition-colors" aria-label="검색">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      </button>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="검색어 입력..."
          className="w-48 md:w-64 px-3 py-1.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button type="button" onClick={() => { setOpen(false); setSuggestions([]); setQuery(""); }} className="p-1.5 rounded-lg hover:bg-muted transition-colors" aria-label="닫기">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
      </form>
      {(suggestions.length > 0 || loading) && (
        <div className="absolute top-full mt-1 right-0 w-72 bg-background border border-border rounded-xl shadow-lg overflow-hidden z-50">
          {loading && <p className="px-4 py-2 text-xs text-muted-foreground">검색 중...</p>}
          {suggestions.map((s, i) => (
            <Link key={i} href={getContentUrl(s)} onClick={() => { setOpen(false); setSuggestions([]); }} className="block px-4 py-2.5 hover:bg-muted transition-colors text-sm">
              <span className="text-xs text-muted-foreground mr-2">{s.content_type_code}</span>
              {s.title}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
