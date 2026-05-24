"use client";

import { useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { spring } from "@/components/motion/tokens";
import type { ReflectionContent } from "@/lib/db/schema/days";
import { ReflectionForm } from "./reflection-form";

type ReflectionDrawerProps = {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  dayId: string;
  dayReflection: ReflectionContent | null;
  alreadyReflected: boolean;
  unfinishedTasks: { id: string; title: string }[];
  hasContent: boolean;
  tomorrowTasks: { id: string; title: string }[];
};

const DRAWER_W = 340;

export const ReflectionDrawer = ({
  isOpen,
  onOpen,
  onClose,
  dayId,
  dayReflection,
  alreadyReflected,
  unfinishedTasks,
  hasContent,
  tomorrowTasks,
}: ReflectionDrawerProps) => {
  const reduce = useReducedMotion();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Fixed trigger tab — right edge, mid-height — hidden when drawer is open */}
      {!isOpen && (
        <div className="fixed right-0 top-1/2 -translate-y-1/2 z-40">
          <button
            type="button"
            onClick={onOpen}
            aria-label="Mở phản tư"
            className="group flex items-center justify-center focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none transition-all hover:bg-white/15"
            style={{
              writingMode: "vertical-rl",
              background: "rgba(255,255,255,0.10)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.20)",
              borderRight: "none",
              borderRadius: "8px 0 0 8px",
              padding: "14px 8px",
              color: "rgba(255,255,255,0.80)",
              fontSize: "11px",
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.08em",
              cursor: "pointer",
              gap: 8,
            }}
          >
            {hasContent && (
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.70)",
                  display: "block",
                  writingMode: "horizontal-tb",
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />
            )}
            Phản tư
          </button>
        </div>
      )}

      {/* Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Light backdrop — keeps video visible */}
            <div
              className="fixed inset-0 z-40"
              style={{ background: "rgba(0,0,0,0.15)" }}
              onClick={onClose}
              aria-hidden="true"
            />

            {/* Sliding panel */}
            <motion.div
              initial={reduce ? { opacity: 0 } : { x: DRAWER_W }}
              animate={reduce ? { opacity: 1 } : { x: 0 }}
              exit={reduce ? { opacity: 0 } : { x: DRAWER_W }}
              transition={spring.snap}
              role="dialog"
              aria-modal="true"
              aria-label="Phản tư"
              className="fixed right-0 top-0 h-screen z-50 flex flex-col overflow-hidden"
              style={{
                width: DRAWER_W,
                background: "rgba(15,15,15,0.50)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                borderLeft: "1px solid rgba(255,255,255,0.12)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 pt-5 pb-4 flex-shrink-0"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.10)" }}
              >
                <span
                  className="font-mono uppercase tracking-wider"
                  style={{ fontSize: "9px", color: "var(--glass-text-muted)" }}
                >
                  Phản tư · Hôm nay
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
                  style={{ background: "rgba(255,255,255,0.10)", color: "var(--glass-text)" }}
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" aria-hidden="true">
                    <path d="M3 3L13 13M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              {/* Form */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                <ReflectionForm
                  dayId={dayId}
                  initialReflection={dayReflection}
                  alreadyReflected={alreadyReflected}
                  unfinishedTasks={unfinishedTasks}
                  initialTomorrowTasks={tomorrowTasks}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
