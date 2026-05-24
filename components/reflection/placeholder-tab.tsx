import Link from "next/link";

type PlaceholderTabProps = {
  type: "history" | "insights";
};

const HistoryIcon = () => (
  <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
    <rect x="4" y="4" width="24" height="24" rx="4" stroke="currentColor" strokeWidth="1.4" />
    <path d="M4 11h24" stroke="currentColor" strokeWidth="1.4" />
    <path d="M11 4v7M21 4v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M9 18h6M9 23h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const InsightsIcon = () => (
  <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
    <path
      d="M4 24L12 16L18 20L28 8"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="16" r="2" fill="currentColor" opacity="0.6" />
    <circle cx="18" cy="20" r="2" fill="currentColor" opacity="0.6" />
    <circle cx="28" cy="8" r="2" fill="currentColor" opacity="0.6" />
  </svg>
);

const CONTENT = {
  history: {
    heading: "Lịch sử sắp ra mắt",
    subtext: "Nhìn lại từng ngày — đang được xây dựng.",
    icon: HistoryIcon,
  },
  insights: {
    heading: "Insights sắp ra mắt",
    subtext: "Streak, thống kê và patterns — đang được xây dựng.",
    icon: InsightsIcon,
  },
};

export const PlaceholderTab = ({ type }: PlaceholderTabProps) => {
  const { heading, subtext, icon: Icon } = CONTENT[type];

  return (
    <div className="flex flex-col items-center justify-center py-8 space-y-3 text-center">
      <div style={{ color: "var(--glass-text-muted)", opacity: 0.5 }}>
        <Icon />
      </div>
      <p className="font-heading text-base text-shadow-soft" style={{ color: "var(--glass-text)" }}>
        {heading}
      </p>
      <p
        className="text-sm leading-relaxed"
        style={{ color: "var(--glass-text-muted)", maxWidth: "200px" }}
      >
        {subtext}
      </p>
      <Link
        href="/today"
        className="mt-1 px-4 py-2 rounded-xl text-xs font-mono transition-all hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        style={{
          border: "1px solid rgba(255,255,255,0.18)",
          color: "var(--glass-text-muted)",
        }}
      >
        Về trang hôm nay
      </Link>
    </div>
  );
};
