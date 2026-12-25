import Link from "next/link";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  basePath?: string;
  searchParams?: Record<string, string>;
  onPageChange?: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalPages,
  basePath,
  searchParams = {},
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  function buildHref(page: number) {
    if (!basePath) return "#";
    const params = new URLSearchParams(searchParams);
    params.set("page", String(page));
    return `${basePath}?${params.toString()}`;
  }

  function handleClick(page: number, e?: React.MouseEvent) {
    if (onPageChange) {
      e?.preventDefault();
      onPageChange(page);
    }
  }

  // Show max 5 page buttons around current
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, start + 4);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  const buttonClass = "px-3 py-2 rounded-lg text-sm hover:bg-muted transition-colors";

  if (onPageChange) {
    return (
      <nav aria-label="페이지네이션" className="flex items-center justify-center gap-1 mt-8">
        {currentPage > 1 && (
          <button onClick={() => handleClick(currentPage - 1)} className={buttonClass} aria-label="이전 페이지">
            &laquo;
          </button>
        )}
        {pages.map((page) => (
          <button
            key={page}
            onClick={() => handleClick(page)}
            className={cn(
              "px-3 py-2 rounded-lg text-sm transition-colors",
              page === currentPage
                ? "bg-primary text-primary-foreground font-semibold"
                : "hover:bg-muted"
            )}
            aria-current={page === currentPage ? "page" : undefined}
          >
            {page}
          </button>
        ))}
        {currentPage < totalPages && (
          <button onClick={() => handleClick(currentPage + 1)} className={buttonClass} aria-label="다음 페이지">
            &raquo;
          </button>
        )}
      </nav>
    );
  }

  return (
    <nav aria-label="페이지네이션" className="flex items-center justify-center gap-1 mt-8">
      {currentPage > 1 && (
        <Link href={buildHref(currentPage - 1)} className={buttonClass} aria-label="이전 페이지">
          &laquo;
        </Link>
      )}
      {pages.map((page) => (
        <Link
          key={page}
          href={buildHref(page)}
          className={cn(
            "px-3 py-2 rounded-lg text-sm transition-colors",
            page === currentPage
              ? "bg-primary text-primary-foreground font-semibold"
              : "hover:bg-muted"
          )}
          aria-current={page === currentPage ? "page" : undefined}
        >
          {page}
        </Link>
      ))}
      {currentPage < totalPages && (
        <Link href={buildHref(currentPage + 1)} className={buttonClass} aria-label="다음 페이지">
          &raquo;
        </Link>
      )}
    </nav>
  );
}
