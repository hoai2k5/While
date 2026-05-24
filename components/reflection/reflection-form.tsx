"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { saveReflectionAction, saveReflectionDraftAction } from "@/server/actions/reflections";
import { Fade } from "@/components/motion/fade";
import { CarryOverModal } from "@/components/task/carry-over-modal";
import { TomorrowPlanner } from "./tomorrow-planner";
import { spring } from "@/components/motion/tokens";
import type { ReflectionContent } from "@/lib/db/schema/days";

type UnfinishedTask = { id: string; title: string };

type ReflectionFormProps = {
  dayId: string;
  initialReflection?: ReflectionContent | null;
  alreadyReflected?: boolean;
  unfinishedTasks?: UnfinishedTask[];
  initialTomorrowTasks?: { id: string; title: string }[];
};

const normalizeLessons = (raw: ReflectionContent["lessons"] | undefined): string[] => {
  if (!raw) return [""];
  if (Array.isArray(raw)) return raw.length > 0 ? raw : [""];
  return raw ? [raw] : [""];
};

const splitGratitude = (s: string): [string, string, string] => {
  const parts = s.split("\n");
  return [parts[0] ?? "", parts[1] ?? "", parts[2] ?? ""];
};

type SaveStatus = "idle" | "saved" | "error";

export const ReflectionForm = ({
  dayId,
  initialReflection,
  alreadyReflected = false,
  unfinishedTasks = [],
  initialTomorrowTasks = [],
}: ReflectionFormProps) => {
  const reduce = useReducedMotion();
  const [lessons, setLessons] = useState<string[]>(() => normalizeLessons(initialReflection?.lessons));
  const [g1, setG1] = useState(splitGratitude(initialReflection?.gratitude ?? "")[0]);
  const [g2, setG2] = useState(splitGratitude(initialReflection?.gratitude ?? "")[1]);
  const [g3, setG3] = useState(splitGratitude(initialReflection?.gratitude ?? "")[2]);
  const [tomorrow, setTomorrow] = useState(initialReflection?.tomorrow ?? "");
  const [reflected, setReflected] = useState(alreadyReflected);
  const [showCarryOver, setShowCarryOver] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [focusedLessonIdx, setFocusedLessonIdx] = useState<number | null>(null);
  const newEntryRef = useRef<HTMLTextAreaElement>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const currentGratitude = useCallback(
    () => [g1, g2, g3].filter(Boolean).join("\n"),
    [g1, g2, g3]
  );

  const showSaved = () => {
    setSaveStatus("saved");
    clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setSaveStatus("idle"), 1800);
  };

  const triggerDraftSave = useCallback(
    (currentLessons: string[], currentTomorrow: string, gratitude: string) => {
      clearTimeout(draftTimer.current);
      draftTimer.current = setTimeout(() => {
        startTransition(async () => {
          const result = await saveReflectionDraftAction(dayId, {
            lessons: currentLessons.filter((l) => l.trim()),
            gratitude,
            tomorrow: currentTomorrow,
            custom: [],
          });
          if (result.ok) showSaved();
          else setSaveStatus("error");
        });
      }, 300);
    },
    [dayId]
  );

  // Lessons blur
  const scheduleDraftSave = useCallback(
    (currentLessons: string[]) => {
      triggerDraftSave(currentLessons, tomorrow, currentGratitude());
    },
    [triggerDraftSave, tomorrow, currentGratitude]
  );

  // Gratitude blur
  const handleGratitudeBlur = useCallback(() => {
    triggerDraftSave(lessons, tomorrow, currentGratitude());
  }, [triggerDraftSave, lessons, tomorrow, currentGratitude]);

  // Tomorrow blur
  const handleTomorrowBlur = useCallback(
    (val: string) => {
      triggerDraftSave(lessons, val, currentGratitude());
    },
    [triggerDraftSave, lessons, currentGratitude]
  );

  useEffect(() => () => { clearTimeout(draftTimer.current); clearTimeout(statusTimer.current); }, []);

  const updateLesson = (idx: number, value: string, el: HTMLTextAreaElement) => {
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
    setLessons((prev) => {
      const next = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const addLesson = () => {
    setLessons((prev) => [...prev, ""]);
    setTimeout(() => newEntryRef.current?.focus(), 40);
  };

  const removeLesson = (idx: number) => {
    setLessons((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length === 0 ? [""] : next;
    });
  };

  const handleSubmit = () => {
    setError(null);
    clearTimeout(draftTimer.current);
    startTransition(async () => {
      const nonEmpty = lessons.filter((l) => l.trim());
      const result = await saveReflectionAction(dayId, {
        lessons: nonEmpty,
        gratitude: currentGratitude(),
        tomorrow,
        custom: [],
      });
      if (result.ok) {
        setReflected(true);
        if (unfinishedTasks.length > 0) {
          setShowCarryOver(true);
        }
      } else {
        setError("Không thể lưu phản tư. Thử lại nhé.");
      }
    });
  };

  if (showCarryOver) {
    return (
      <Fade>
        <CarryOverModal tasks={unfinishedTasks} onDone={() => setShowCarryOver(false)} />
      </Fade>
    );
  }

  const sectionLabel: React.CSSProperties = {
    display: "block",
    fontSize: "9px",
    letterSpacing: "0.1em",
    color: "var(--glass-text-muted)",
    fontWeight: 500,
    textTransform: "uppercase",
    fontFamily: "var(--font-mono)",
    marginBottom: "8px",
  };

  const ghostArea =
    "w-full bg-transparent focus:outline-none placeholder:italic placeholder:text-white/35 text-sm leading-relaxed resize-none";
  const ghostInput =
    "flex-1 bg-transparent focus:outline-none placeholder:text-white/35 text-sm leading-relaxed min-w-0";
  const hairline = "border-b border-white/15";

  const gratitudeRows: [string, (v: string) => void, number][] = [
    [g1, setG1, 1],
    [g2, setG2, 2],
    [g3, setG3, 3],
  ];

  return (
    <div className="space-y-5">
      {/* BÀI HỌC HÔM NAY */}
      <section>
        <span style={sectionLabel}>BÀI HỌC · HÔM NAY</span>

        <div className="space-y-2">
          {lessons.map((entry, idx) => {
            const isLast = idx === lessons.length - 1;
            return (
              <div key={idx} className={`flex items-start gap-2 group ${hairline} pb-1`}>
                <textarea
                  ref={isLast && idx > 0 ? newEntryRef : undefined}
                  value={entry}
                  rows={1}
                  onChange={(e) => updateLesson(idx, e.target.value, e.currentTarget)}
                  onFocus={() => setFocusedLessonIdx(idx)}
                  onBlur={() => {
                    setFocusedLessonIdx(null);
                    scheduleDraftSave(lessons);
                  }}
                  placeholder={`Điều bạn học được${lessons.length > 1 ? ` #${idx + 1}` : ""}...`}
                  aria-label={`Bài học thứ ${idx + 1}`}
                  className={`${ghostArea} flex-1 py-1`}
                  style={{
                    color: "var(--glass-text)",
                    minHeight: focusedLessonIdx === idx ? "56px" : "28px",
                    transition: "min-height 0.15s ease",
                    overflowY: "hidden",
                  }}
                />
                {lessons.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLesson(idx)}
                    aria-label="Xoá mục này"
                    className="mt-1.5 opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity flex-shrink-0 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent rounded"
                    style={{ color: "var(--glass-text-muted)" }}
                  >
                    <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" aria-hidden="true">
                      <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={addLesson}
          className="mt-2 text-xs font-mono transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-accent rounded px-0.5"
          style={{ color: "var(--glass-text-muted)", opacity: 0.7 }}
        >
          ＋ Thêm bài học
        </button>
      </section>

      {/* BIẾT ƠN · 3 điều */}
      <section>
        <span style={sectionLabel}>BIẾT ƠN · 3 ĐIỀU</span>
        <div className="space-y-2">
          {gratitudeRows.map(([value, setter, n]) => (
            <div key={n} className={`flex items-center gap-2 ${hairline} py-1`}>
              <span
                className="font-mono text-xs flex-shrink-0 w-4 text-shadow-soft"
                style={{ color: "var(--glass-text-muted)" }}
              >
                {n}.
              </span>
              <input
                type="text"
                value={value}
                onChange={(e) => setter(e.target.value)}
                onBlur={handleGratitudeBlur}
                placeholder={`Điều thứ ${n}...`}
                aria-label={`Điều biết ơn thứ ${n}`}
                className={ghostInput}
                style={{ color: "var(--glass-text)" }}
              />
            </div>
          ))}
        </div>
      </section>

      {/* NGÀY MAI — task planner */}
      <TomorrowPlanner initialTasks={initialTomorrowTasks} />

      {/* NGÀY MAI — ghi chú tự do */}
      <section>
        <label htmlFor="reflection-tomorrow" style={sectionLabel}>
          GHI CHÚ (tuỳ chọn)
        </label>
        <textarea
          id="reflection-tomorrow"
          value={tomorrow}
          onChange={(e) => setTomorrow(e.target.value)}
          onBlur={(e) => handleTomorrowBlur(e.target.value)}
          placeholder="Ghi chú thêm cho ngày mai..."
          rows={2}
          className={`${ghostArea} ${hairline} py-1.5`}
          style={{ color: "var(--glass-text)", minHeight: "48px" }}
        />
      </section>

      {/* Save status indicator */}
      <div style={{ minHeight: "16px" }}>
        {saveStatus === "saved" && (
          <p
            className="text-xs font-mono"
            style={{ color: "rgba(255,255,255,0.45)", transition: "opacity 0.3s" }}
          >
            ✓ Đã lưu
          </p>
        )}
        {saveStatus === "error" && (
          <p className="text-xs font-mono" style={{ color: "rgba(255,100,100,0.80)" }}>
            Lưu thất bại, thử lại
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm" style={{ color: "var(--glass-text-muted)" }}>
          {error}
        </p>
      )}

      {/* CTA */}
      <motion.button
        type="button"
        onClick={handleSubmit}
        disabled={isPending}
        whileHover={reduce ? undefined : { scale: 1.01 }}
        transition={spring.soft}
        className="w-full py-3 rounded-xl font-heading text-base transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent disabled:opacity-50 text-shadow-soft"
        style={{
          background: "rgba(255,255,255,0.18)",
          border: "1px solid rgba(255,255,255,0.28)",
          backdropFilter: "blur(12px)",
          color: "var(--glass-text)",
        }}
      >
        {isPending
          ? "Đang lưu..."
          : reflected
          ? "Đã kết thúc · Chỉnh sửa"
          : "Kết thúc ngày ✦"}
      </motion.button>
    </div>
  );
};
