import Link from "next/link";

export default function MarketingPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
      {/* Hero */}
      <div className="w-full max-w-[720px] space-y-6 text-center">
        <h1
          className="text-4xl sm:text-5xl leading-tight text-foreground"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          3 việc quan trọng.
          <br />
          1 ngày có ý nghĩa.
        </h1>

        <p className="text-lg text-muted max-w-md mx-auto">
          While giúp bạn tập trung vào điều thực sự quan trọng — và phản tư
          cuối ngày.
        </p>

        {/* CTA card — glassmorphism */}
        <div className="glass-card mx-auto mt-10 max-w-sm px-8 py-10 space-y-4">
          <Link
            href="/register"
            className="block w-full rounded-[var(--radius-input)] bg-accent px-6 py-3 text-center text-base font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            style={{ minHeight: "44px", lineHeight: "1.5" }}
          >
            Bắt đầu miễn phí
          </Link>

          <Link
            href="/login"
            className="block w-full rounded-[var(--radius-input)] border border-border px-6 py-3 text-center text-base text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            style={{ minHeight: "44px", lineHeight: "1.5" }}
          >
            Đăng nhập
          </Link>
        </div>

        {/* Quiet footer note */}
        <p
          className="text-sm text-muted mt-8"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          Không quảng cáo. Không xếp hạng. Chỉ 3 việc mỗi ngày.
        </p>
      </div>
    </div>
  );
}
