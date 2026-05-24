"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { spring, duration } from "@/components/motion/tokens";
import { Icon } from "@/components/ui/icon";
import { WhileLogo, WhileWordmark } from "@/components/ui/logo";
import type { Route } from "next";

// ── Avatar ────────────────────────────────────────────────────────────────────

type AvatarProps = {
  name: string | null;
  image: string | null;
  expanded: boolean;
};

const SidebarAvatar = ({ name, image, expanded }: AvatarProps) => {
  const initials = name
    ? name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("")
    : "?";

  const circle = (
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: "50%",
        flexShrink: 0,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.18)",
        background: image ? "transparent" : "rgba(255,255,255,0.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 11,
        fontWeight: 600,
        color: "rgba(255,255,255,0.75)",
        fontFamily: "var(--font-body)",
      }}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={name ?? "avatar"} width={32} height={32} style={{ objectFit: "cover", width: "100%", height: "100%" }} />
      ) : (
        initials
      )}
    </div>
  );

  return (
    <Link
      href={"/settings" as Route}
      title={!expanded ? (name ?? "Tài khoản") : undefined}
      className="group relative flex items-center gap-3 rounded-xl py-2 min-h-[44px] hover:bg-white/[0.08] transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
      style={{ paddingLeft: expanded ? 10 : 0, justifyContent: expanded ? "flex-start" : "center" }}
    >
      {circle}
      <AnimatePresence>
        {expanded && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.micro }}
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.55)",
              fontFamily: "var(--font-body)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: 96,
            }}
          >
            {name ?? "Tài khoản"}
          </motion.span>
        )}
      </AnimatePresence>
      {!expanded && (
        <div
          className="absolute left-full ml-2 px-2 py-1 rounded-lg text-xs whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50"
          style={{
            background: "rgba(0,0,0,0.75)",
            color: "rgba(255,255,255,0.9)",
            backdropFilter: "blur(4px)",
          }}
        >
          {name ?? "Tài khoản"}
        </div>
      )}
    </Link>
  );
};

// ── Nav item ─────────────────────────────────────────────────────────────────

type NavItemProps = {
  href: string;
  label: string;
  iconName: string;
  isActive: boolean;
  expanded: boolean;
};

const NavItem = ({ href, label, iconName, isActive, expanded }: NavItemProps) => (
  <Link
    href={href as Route}
    title={!expanded ? label : undefined}
    className={`group relative flex items-center gap-3 rounded-xl py-2 min-h-[40px] transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none ${expanded ? "px-2.5" : "justify-center px-0"
      } ${isActive ? "bg-white/15" : "hover:bg-white/[0.08]"}`}
    style={{ color: isActive ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.6)" }}
  >
    <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
      <Icon name={iconName} size={18} />
    </span>
    <AnimatePresence>
      {expanded && (
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: duration.micro }}
          className="text-[13px] whitespace-nowrap overflow-hidden leading-none"
          style={{ fontFamily: "var(--font-body)" }}
        >
          {label}
        </motion.span>
      )}
    </AnimatePresence>
    {!expanded && (
      <div
        className="absolute left-full ml-2 px-2 py-1 rounded-lg text-xs whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50"
        style={{
          background: "rgba(0,0,0,0.75)",
          color: "rgba(255,255,255,0.9)",
          backdropFilter: "blur(4px)",
        }}
      >
        {label}
      </div>
    )}
  </Link>
);

// ── Nav config ────────────────────────────────────────────────────────────────

const NAV_MAIN = [
  { href: "/today", label: "Hôm nay", iconName: "sun" },
  { href: "/calendar", label: "Lịch sử", iconName: "calendar" },
  { href: "/insights", label: "Insights", iconName: "chart-line-up" },
  { href: "/search", label: "Tìm kiếm", iconName: "search" },
] as const;

const NAV_BOTTOM = [
  { href: "/settings", label: "Cài đặt", iconName: "settings" },
] as const;

// ── Sidebar ───────────────────────────────────────────────────────────────────

type SidebarProps = {
  userName: string | null;
  userImage: string | null;
};

export const Sidebar = ({ userName, userImage }: SidebarProps) => {
  const [expanded, setExpanded] = useState(false);
  const pathname = usePathname();

  // Fix #4: keep --sidebar-w in sync so TaskPanel can position itself correctly
  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-w", expanded ? "160px" : "52px");
  }, [expanded]);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <motion.nav
        animate={{ width: expanded ? 160 : 52 }}
        transition={spring.soft}
        className="fixed left-0 top-0 h-screen z-30 flex-col hidden lg:flex"
        style={{
          background: "rgba(0,0,0,0.15)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderRight: "1px solid rgba(255,255,255,0.08)",
        }}
        aria-label="Điều hướng chính"
      >
        {/* Logo */}
        <div className="h-14 flex items-center px-2.5 flex-shrink-0 overflow-hidden">
          {expanded ? (
            <WhileWordmark size={40} textSize={20} />
          ) : (
            <WhileLogo size={50} />
          )}
        </div>

        {/* Main nav */}
        <div className="flex-1 flex flex-col gap-1 px-2 pt-1">
          {NAV_MAIN.map((item) => (
            <NavItem
              key={item.href}
              href={item.href}
              label={item.label}
              iconName={item.iconName}
              isActive={isActive(item.href)}
              expanded={expanded}
            />
          ))}
        </div>

        {/* Bottom nav */}
        <div className="flex flex-col gap-1 px-2 pb-3">
          {NAV_BOTTOM.map((item) => (
            <NavItem
              key={item.href}
              href={item.href}
              label={item.label}
              iconName={item.iconName}
              isActive={isActive(item.href)}
              expanded={expanded}
            />
          ))}
          {/* Avatar — below settings, links to /settings */}
          <div style={{ borderTop: "0.5px solid rgba(255,255,255,0.08)", marginTop: 4, paddingTop: 4 }}>
            <SidebarAvatar name={userName} image={userImage} expanded={expanded} />
          </div>
        </div>

        {/* Toggle tab — protrudes past sidebar right edge */}
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="absolute flex items-center justify-center transition-colors focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
          style={{
            top: "50%",
            transform: "translateY(-50%)",
            right: "-20px",
            width: "20px",
            height: "48px",
            borderRadius: "0 8px 8px 0",
            background: "rgba(255,255,255,0.10)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            border: "1px solid rgba(255,255,255,0.18)",
            borderLeft: "none",
            color: "rgba(255,255,255,0.7)",
          }}
          aria-label={expanded ? "Thu gọn menu" : "Mở rộng menu"}
        >
          <Icon name={expanded ? "angle-left" : "angle-right"} size={14} />
        </button>
      </motion.nav>

      {/* Mobile backdrop when expanded */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.micro }}
            className="fixed inset-0 z-20 lg:hidden"
            onClick={() => setExpanded(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
    </>
  );
};
