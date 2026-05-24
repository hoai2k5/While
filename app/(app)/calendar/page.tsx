import Link from "next/link";

export default function CalendarPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
      <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true" style={{ color: "rgba(255,255,255,0.45)" }}>
        <rect x="4" y="4" width="24" height="24" rx="4" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4 11h24" stroke="currentColor" strokeWidth="1.4" />
        <path d="M11 4v7M21 4v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M9 18h6M9 23h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <p className="font-heading text-[20px] text-shadow-soft" style={{ color: "rgba(255,255,255,0.85)" }}>
        Lịch sử sắp ra mắt
      </p>
      <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.45)", maxWidth: "220px" }}>
        Nhìn lại từng ngày — đang được xây dựng.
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
