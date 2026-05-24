import Link from "next/link";

export default function SearchPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
      <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none" aria-hidden="true" style={{ color: "rgba(255,255,255,0.45)" }}>
        <circle cx="14" cy="14" r="9" stroke="currentColor" strokeWidth="1.4" />
        <path d="M25 25l-4.5-4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <p className="font-heading text-[20px] text-shadow-soft" style={{ color: "rgba(255,255,255,0.85)" }}>
        Tìm kiếm sắp ra mắt
      </p>
      <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.45)", maxWidth: "220px" }}>
        Tìm task, bài học và ghi chú — đang được xây dựng.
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
