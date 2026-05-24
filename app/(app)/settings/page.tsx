import Link from "next/link";

export default function SettingsPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
      <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true" style={{ color: "rgba(255,255,255,0.45)" }}>
        <circle cx="16" cy="16" r="4" stroke="currentColor" strokeWidth="1.4" />
        <path d="M25.7 20a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V26a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 0015 24.7a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 0011 20.18a1.65 1.65 0 00-1.51-1H9a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 0010.3 14a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 0015 9.68a1.65 1.65 0 001-1.51V8a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0025.7 14a1.65 1.65 0 001.51 1H27a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <p className="font-heading text-[20px] text-shadow-soft" style={{ color: "rgba(255,255,255,0.85)" }}>
        Cài đặt sắp ra mắt
      </p>
      <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.45)", maxWidth: "220px" }}>
        Theme, timezone và tuỳ chỉnh — đang được xây dựng.
      </p>
      <Link
        href="/today"
        className="mt-2 px-4 py-2 rounded-xl text-xs font-mono transition-all hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        style={{ border: "1px solid rgba(255,255,255,0.18)", color: "rgba(255,255,255,0.55)" }}
      >
        ← Về hôm nay
      </Link>
    </div>
  );
}
