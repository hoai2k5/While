"use client";

import { useEffect } from "react";

export default function TodayError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Today page error:", error);
  }, [error]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-4xl text-foreground">Ôi, có lỗi rồi.</h1>
        <p className="font-mono text-sm text-muted">
          Không thể tải trang hôm nay. Vui lòng thử lại.
        </p>
      </div>
      <button
        type="button"
        onClick={reset}
        className="text-sm bg-accent text-white px-4 py-2 rounded-lg min-h-[44px] hover:opacity-90 transition-opacity focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        Thử lại
      </button>
    </div>
  );
}
