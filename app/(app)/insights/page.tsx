import Link from "next/link";

export default function InsightsPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
      <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true" style={{ color: "rgba(255,255,255,0.45)" }}>
        <path d="M4 24L12 16L18 20L28 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="16" r="2" fill="currentColor" opacity="0.6" />
        <circle cx="18" cy="20" r="2" fill="currentColor" opacity="0.6" />
        <circle cx="28" cy="8" r="2" fill="currentColor" opacity="0.6" />
      </svg>
      <p className="font-heading text-[20px] text-shadow-soft" style={{ color: "rgba(255,255,255,0.85)" }}>
        Insights sắp ra mắt
      </p>
      <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.45)", maxWidth: "220px" }}>
        Streak, thống kê và patterns — đang được xây dựng.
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
