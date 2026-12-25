"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import SafeHTML from "@/components/ui/SafeHTML";
import type { ContentItem, FAQData } from "@/lib/types";

interface FAQGroup {
  category: string;
  items: ContentItem<FAQData>[];
}

interface FAQClientProps {
  grouped: FAQGroup[];
  categories: string[];
}

export default function FAQClient({ grouped, categories }: FAQClientProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const filtered = grouped
    .filter((g) => !activeCategory || g.category === activeCategory)
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (item) =>
          !search ||
          item.data.question.toLowerCase().includes(search.toLowerCase()) ||
          item.data.answer.toLowerCase().includes(search.toLowerCase())
      ),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      {/* Search */}
      <div className="relative mb-6">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
        </svg>
        <input
          type="text"
          placeholder="질문 검색..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        <button
          onClick={() => setActiveCategory(null)}
          className={cn(
            "px-3 py-1.5 rounded-full text-sm font-medium transition-colors",
            !activeCategory
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground hover:text-foreground"
          )}
        >
          전체
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "px-3 py-1.5 rounded-full text-sm font-medium transition-colors",
              activeCategory === cat
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* FAQ list */}
      {filtered.map((group) => (
        <div key={group.category} className="mb-8">
          <h2 className="text-lg font-semibold mb-3">{group.category}</h2>
          <div className="space-y-2">
            {group.items.map((item) => (
              <details
                key={item.id}
                className="group border border-border rounded-xl overflow-hidden"
              >
                <summary className="flex items-center justify-between px-4 py-3 cursor-pointer font-medium text-sm hover:bg-muted/50 transition-colors">
                  <span>{item.data.question}</span>
                  <svg
                    className="shrink-0 ml-2 w-4 h-4 transition-transform group-open:rotate-180"
                    xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <div className="border-t border-border px-4 py-3">
                  <SafeHTML
                    html={item.data.answer}
                    className="prose prose-sm max-w-none text-muted-foreground"
                  />
                </div>
              </details>
            ))}
          </div>
        </div>
      ))}

      {filtered.length === 0 && (
        <p className="text-center text-muted-foreground py-16">
          검색 결과가 없습니다.
        </p>
      )}
    </>
  );
}
