"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { spring } from "@/components/motion/tokens";
import { Icon } from "@/components/ui/icon";
import type { ReflectionContent } from "@/lib/db/schema/days";
import { saveReflectionDraftAction } from "@/server/actions/reflections";

type Props = {
  dayId: string;
  dayReflection: ReflectionContent | null;
  onEndDay: () => void;
};

type SaveState = "idle" | "saving" | "saved";

const STORAGE_KEY = "while:reflection-panel-collapsed";

const initLesson = (r: ReflectionContent | null): string => {
  if (!r) return "";
  return Array.isArray(r.lessons) ? r.lessons[0] ?? "" : r.lessons ?? "";
};

const initGratitudes = (r: ReflectionContent | null): [string, string, string] => {
  if (!r?.gratitude) return ["", "", ""];
  const parts = r.gratitude.split("\n").filter(Boolean);
  return [parts[0] ?? "", parts[1] ?? "", parts[2] ?? ""];
};

export const ReflectionPanel = ({ dayId, dayReflection, onEndDay }: Props) => {
  const reduce = useReducedMotion();
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(STORAGE_KEY) === "1";
  });
  const [lesson, setLesson] = useState(() => initLesson(dayReflection));
  const [gratitudes, setGratitudes] = useState<[string, string, string]>(() =>
    initGratitudes(dayReflection)
  );
  const [activeGratIdx, setActiveGratIdx] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const toggle = () =>
    setCollapsed((v) => {
      const next = !v;
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      return next;
    });

  const autoSave = async (opts?: {
    gratitudes?: [string, string, string];
    lesson?: string;
  }) => {
    const lessonVal = opts?.lesson ?? lesson;
    const gratitudesVal = opts?.gratitudes ?? gratitudes;
    setSaveState("saving");
    try {
      const result = await saveReflectionDraftAction(dayId, {
        lessons: lessonVal ? [lessonVal] : [],
        gratitude: gratitudesVal.filter(Boolean).join("\n"),
        tomorrow: dayReflection?.tomorrow ?? "",
        custom: dayReflection?.custom ?? [],
      });
      if (!result.ok) {
        console.error("[ReflectionPanel] Save failed:", result.error);
        setSaveState("idle");
      } else {
        setSaveState("saved");
        setTimeout(() => setSaveState("idle"), 2000);
      }
    } catch {
      setSaveState("idle");
    }
  };

  const sharedInputStyle: React.CSSProperties = {
    width: "100%",
    background: "transparent",
    border: "none",
    color: "rgba(255,255,255,0.80)",
    fontSize: 11,
    lineHeight: 1.5,
    padding: 0,
    resize: "none",
    outline: "none",
    fontFamily: "var(--font-body)",
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        right: 16,
        zIndex: 30,
        width: 210,
      }}
    >
      <AnimatePresence mode="wait">
        {collapsed ? (
          <motion.button
            key="pill"
            type="button"
            onClick={toggle}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? {} : { opacity: 0, y: 4 }}
            transition={spring.soft}
            className="flex items-center gap-2 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
            style={{
              background: "rgba(18,14,8,0.72)",
              border: "0.5px solid rgba(160,200,255,0.18)",
              borderRadius: 20,
              padding: "6px 14px",
              color: "rgba(255,255,255,0.75)",
              fontSize: 12,
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.04em",
              cursor: "pointer",
              marginLeft: "auto",
              display: "flex",
            }}
            aria-label="Mở bảng phản tư"
          >
            <span style={{ color: "rgba(160,200,255,0.6)", display: "flex", alignItems: "center" }}>
              <Icon name="moon" size={12} />
            </span>
            <span>Buổi tối &nbsp;mở ↓</span>
          </motion.button>
        ) : (
          <motion.div
            key="panel"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? {} : { opacity: 0, y: 8 }}
            transition={spring.soft}
            style={{
              background: "rgba(18,14,8,0.62)",
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
              border: "0.5px solid rgba(160,200,255,0.12)",
              borderRadius: 10,
              overflow: "hidden",
            }}
          >
            {/* Top accent gradient line */}
            <div
              style={{
                height: 2,
                background:
                  "linear-gradient(to right, transparent, rgba(160,200,255,0.35), transparent)",
              }}
            />

            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "7px 10px 5px",
                borderBottom: "0.5px solid rgba(255,255,255,0.06)",
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  letterSpacing: "0.1em",
                  color: "rgba(160,200,255,0.55)",
                  fontFamily: "var(--font-mono)",
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <Icon name="moon" size={13} />
                BUỔI TỐI
              </span>

              {/* Right side: save indicator + collapse */}
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <AnimatePresence>
                  {saveState !== "idle" && (
                    <motion.span
                      key={saveState}
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={reduce ? {} : { opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      style={{
                        fontSize: 9,
                        fontFamily: "var(--font-mono)",
                        color:
                          saveState === "saved"
                            ? "rgba(120,210,140,0.75)"
                            : "rgba(255,255,255,0.35)",
                        letterSpacing: "0.04em",
                      }}
                    >
                      {saveState === "saving" ? "đang lưu..." : "đã lưu ✓"}
                    </motion.span>
                  )}
                </AnimatePresence>
                <button
                  type="button"
                  onClick={toggle}
                  className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
                  style={{
                    fontSize: 10,
                    color: "rgba(255,255,255,0.4)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "0 2px",
                  }}
                  aria-label="Thu gọn bảng phản tư"
                >
                  thu gọn ↑
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ padding: "8px 10px" }}>

              {/* Section 1 — BÀI HỌC */}
              <div style={{ marginBottom: 8 }}>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 9,
                    letterSpacing: "0.08em",
                    color: "rgba(160,200,255,0.50)",
                    fontFamily: "var(--font-mono)",
                    marginBottom: 6,
                  }}
                >
                  <Icon name="book-open-reader" size={9} />
                  BÀI HỌC
                </span>
                <div
                  style={{
                    borderLeft: "2px solid rgba(160,200,255,0.25)",
                    paddingLeft: 7,
                  }}
                >
                  <textarea
                    value={lesson}
                    onChange={(e) => setLesson(e.target.value)}
                    onBlur={(e) => void autoSave({ lesson: e.target.value })}
                    rows={3}
                    placeholder="Hôm nay bạn rút ra được gì..."
                    aria-label="Bài học hôm nay"
                    style={{
                      ...sharedInputStyle,
                      fontStyle: "italic",
                      minHeight: 54,
                    }}
                  />
                </div>
              </div>

              {/* Section 2 — BIẾT ƠN (tab + shared textarea) */}
              <div style={{ marginBottom: 10 }}>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 9,
                    letterSpacing: "0.08em",
                    color: "rgba(255,255,255,0.30)",
                    fontFamily: "var(--font-mono)",
                    marginBottom: 5,
                  }}
                >
                  <Icon name="heart" size={9} />
                  BIẾT ƠN · 3 ĐIỀU
                </span>

                {/* 3 tab cards */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: 4,
                    marginBottom: 6,
                  }}
                >
                  {([0, 1, 2] as const).map((i) => {
                    const isActive = activeGratIdx === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setActiveGratIdx(i)}
                        className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
                        style={{
                          background: isActive
                            ? "rgba(160,200,255,0.10)"
                            : "rgba(255,255,255,0.04)",
                          border: isActive
                            ? "0.5px solid rgba(160,200,255,0.28)"
                            : "0.5px solid rgba(255,255,255,0.07)",
                          borderRadius: 5,
                          padding: "5px 4px",
                          cursor: "pointer",
                          textAlign: "left",
                          minHeight: 36,
                          transition: "background 0.15s, border-color 0.15s",
                        }}
                      >
                        <div
                          style={{
                            fontSize: 8,
                            fontFamily: "var(--font-mono)",
                            color: isActive
                              ? "rgba(160,200,255,0.65)"
                              : "rgba(255,255,255,0.25)",
                            marginBottom: 2,
                            letterSpacing: "0.06em",
                          }}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </div>
                        <div
                          style={{
                            fontSize: 9,
                            color: gratitudes[i]
                              ? "rgba(255,255,255,0.65)"
                              : "rgba(255,255,255,0.22)",
                            overflow: "hidden",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            lineHeight: 1.4,
                            fontFamily: "var(--font-body)",
                          }}
                        >
                          {gratitudes[i] || "..."}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Shared textarea */}
                <div
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "0.5px solid rgba(255,255,255,0.08)",
                    borderRadius: 6,
                    padding: "5px 7px",
                  }}
                >
                  <div
                    style={{
                      fontSize: 8,
                      fontFamily: "var(--font-mono)",
                      color: "rgba(160,200,255,0.40)",
                      letterSpacing: "0.06em",
                      marginBottom: 3,
                    }}
                  >
                    Điều {String(activeGratIdx + 1).padStart(2, "0")}
                  </div>
                  <textarea
                    key={activeGratIdx}
                    value={gratitudes[activeGratIdx]}
                    onChange={(e) => {
                      const next = [...gratitudes] as [string, string, string];
                      next[activeGratIdx] = e.target.value;
                      setGratitudes(next);
                    }}
                    onBlur={(e) => {
                      const next = [...gratitudes] as [string, string, string];
                      next[activeGratIdx] = e.target.value;
                      void autoSave({ gratitudes: next });
                    }}
                    rows={2}
                    placeholder="Viết thêm chi tiết..."
                    aria-label={`Điều biết ơn ${activeGratIdx + 1}`}
                    style={{
                      ...sharedInputStyle,
                      fontSize: 11,
                      minHeight: 36,
                    }}
                  />
                </div>
              </div>

              {/* CTA */}
              <motion.button
                type="button"
                onClick={onEndDay}
                whileHover={reduce ? undefined : { opacity: 0.9 }}
                whileTap={reduce ? undefined : { scale: 0.97 }}
                transition={spring.soft}
                className="focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
                style={{
                  display: "block",
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 7,
                  background: "rgba(160,200,255,0.10)",
                  border: "0.5px solid rgba(160,200,255,0.25)",
                  color: "rgba(255,255,255,0.80)",
                  fontFamily: "var(--font-heading)",
                  fontSize: 12,
                  letterSpacing: "0.02em",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                Kết thúc ngày ✦
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
