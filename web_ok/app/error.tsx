"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="mb-6 text-6xl">!</div>
      <h1 className="text-2xl font-bold mb-2">오류가 발생했습니다</h1>
      <p className="text-muted-foreground mb-8">
        일시적인 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.
      </p>
      <button
        onClick={reset}
        className="px-6 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
      >
        다시 시도
      </button>
    </div>
  );
}
