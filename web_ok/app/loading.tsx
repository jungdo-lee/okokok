export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 animate-pulse">
      {/* Banner skeleton */}
      <div className="rounded-2xl bg-muted h-64 mb-12" />

      {/* Notice skeleton */}
      <div className="h-6 bg-muted rounded w-32 mb-4" />
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2">
              <div className="h-5 w-12 bg-muted rounded-full" />
              <div className="h-4 bg-muted rounded w-48" />
            </div>
            <div className="h-3 bg-muted rounded w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
