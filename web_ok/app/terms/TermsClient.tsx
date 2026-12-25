"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import SafeHTML from "@/components/ui/SafeHTML";
import Badge from "@/components/ui/Badge";
import type { ContentItem, TermsData } from "@/lib/types";

interface TermsType {
  type: string;
  item: ContentItem<TermsData>;
}

interface TermsClientProps {
  types: TermsType[];
}

export default function TermsClient({ types }: TermsClientProps) {
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") || types[0]?.type || "";
  const [activeType, setActiveType] = useState(initialType);

  const active = types.find((t) => t.type === activeType) || types[0];

  if (types.length === 0) {
    return (
      <p className="text-center text-muted-foreground py-16">
        등록된 약관이 없습니다.
      </p>
    );
  }

  return (
    <>
      {/* Type tabs */}
      <div className="flex flex-wrap gap-2 mb-8 border-b border-border pb-4">
        {types.map((t) => (
          <button
            key={t.type}
            onClick={() => setActiveType(t.type)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
              activeType === t.type
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {t.type}
          </button>
        ))}
      </div>

      {/* Active terms content */}
      {active && (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-lg font-bold">{active.item.data.title}</h2>
            {active.item.data.version && (
              <Badge>v{active.item.data.version}</Badge>
            )}
          </div>
          {active.item.data.effective_date && (
            <p className="text-sm text-muted-foreground mb-6">
              시행일: {formatDate(active.item.data.effective_date)}
            </p>
          )}
          <SafeHTML
            html={active.item.data.content}
            className="prose max-w-none"
          />
        </div>
      )}
    </>
  );
}
