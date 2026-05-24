"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimate, useReducedMotion } from "framer-motion";
import { duration } from "@/components/motion/tokens";

const TZ = "Asia/Ho_Chi_Minh";
const WEEK_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const STREAK_DAYS = 14;

type DayStatus = { date: string; reflected: boolean; highDone: number };
type Props = { recentDayStatuses: DayStatus[] };

// ─── flip clock ─────────────────────────────────────────────────────────────

const FlipCard = ({ digit }: { digit: string }) => {
  const [scope, animate] = useAnimate();
  const reduce = useReducedMotion();
  const [displayed, setDisplayed] = useState(digit);
  const digitRef = useRef(digit);

  useEffect(() => {
    if (digit === digitRef.current) return;
    digitRef.current = digit;

    if (reduce || !scope.current) {
      setDisplayed(digit);
      return;
    }

    void animate(scope.current, { rotateX: -90 }, { duration: 0.14, ease: "easeIn" }).then(() => {
      setDisplayed(digit);
      void animate(scope.current, { rotateX: 90 }, { duration: 0 }).then(() =>
        void animate(scope.current, { rotateX: 0 }, { duration: 0.14, ease: "easeOut" })
      );
    });
  }, [digit, reduce, animate, scope]);

  return (
    <div style={{ perspective: "200px", width: 22, height: 28, flexShrink: 0 }}>
      <div
        ref={scope}
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "rgba(255,255,255,0.07)",
          borderRadius: 4,
          fontSize: 16,
          fontFamily: "var(--font-mono)",
          fontWeight: 600,
          color: "rgba(215,185,100,0.88)",
          userSelect: "none",
          boxShadow: "inset 0 0 0 0.5px rgba(255,255,255,0.07)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {displayed}
        {/* Center crease line — classic split-flap look */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            height: "0.5px",
            background: "rgba(0,0,0,0.40)",
            pointerEvents: "none",
          }}
        />
      </div>
    </div>
  );
};

const FlipClock = ({ hour, minute }: { hour: number; minute: number }) => {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  const colonStyle: React.CSSProperties = {
    fontSize: 13,
    fontFamily: "var(--font-mono)",
    fontWeight: 700,
    color: "rgba(215,185,100,0.45)",
    lineHeight: 1,
    paddingBottom: 2,
    letterSpacing: "-0.06em",
    flexShrink: 0,
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
      <FlipCard digit={hh[0]} />
      <FlipCard digit={hh[1]} />
      <span style={colonStyle}>:</span>
      <FlipCard digit={mm[0]} />
      <FlipCard digit={mm[1]} />
    </div>
  );
};

// JS getDay() returns 0=Sun; convert to Mon-indexed (0=Mon, 6=Sun)
const toMonIndexed = (jsDay: number) => (jsDay === 0 ? 6 : jsDay - 1);

type ClockState = {
  dayNum: number;
  weekdayLong: string; // e.g. "Chủ Nhật"
  monthNum: number;    // 1-12
  yearNum: number;
  hour: number;        // 0-23
  minute: number;      // 0-59
  todayStr: string;    // "YYYY-MM-DD" in TZ
  firstDow: number;    // Mon-indexed weekday of month's 1st day
  daysInMonth: number;
};

const computeClock = (now: Date): ClockState => {
  // Get "YYYY-MM-DD" in TZ
  const localDate = now.toLocaleDateString("fr-CA", { timeZone: TZ });
  const [yearStr, monthStr, dayStr] = localDate.split("-");
  const yearNum = parseInt(yearStr, 10);
  const monthNum = parseInt(monthStr, 10);
  const dayNum = parseInt(dayStr, 10);

  // Hour in TZ (handle "24" → 0)
  const rawHour = parseInt(
    now.toLocaleString("en-US", { timeZone: TZ, hour: "2-digit", hour12: false }),
    10
  );
  const hour = rawHour === 24 || isNaN(rawHour) ? 0 : rawHour;

  // Minute in TZ
  const rawMinute = parseInt(
    now.toLocaleString("en-US", { timeZone: TZ, minute: "2-digit" }),
    10
  );
  const minute = isNaN(rawMinute) ? 0 : rawMinute;

  // Full weekday name in Vietnamese, capitalized
  const rawWeekday = now.toLocaleDateString("vi-VN", { timeZone: TZ, weekday: "long" });
  const weekdayLong = rawWeekday.charAt(0).toUpperCase() + rawWeekday.slice(1);

  // Calendar grid data — calendar dates are timezone-independent for weekday purposes
  const firstDayJsDow = new Date(Date.UTC(yearNum, monthNum - 1, 1)).getUTCDay();
  const firstDow = toMonIndexed(firstDayJsDow);
  const daysInMonth = new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate();

  return { dayNum, weekdayLong, monthNum, yearNum, hour, minute, todayStr: localDate, firstDow, daysInMonth };
};

const buildCalendarCells = (firstDow: number, daysInMonth: number): (number | null)[] => {
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
};

// Build last n date strings ("YYYY-MM-DD") in TZ, oldest first, based on todayStr
const buildStreakDates = (todayStr: string, n: number): string[] => {
  const [y, m, d] = todayStr.split("-").map(Number);
  const dates: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    dates.push(dt.toISOString().slice(0, 10));
  }
  return dates;
};

// ─── component ──────────────────────────────────────────────────────────────

export const CalendarWidget = ({ recentDayStatuses }: Props) => {
  const reduce = useReducedMotion();
  const [clock, setClock] = useState<ClockState>(() => computeClock(new Date()));

  useEffect(() => {
    const tick = () => setClock(computeClock(new Date()));
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  const { dayNum, weekdayLong, monthNum, yearNum, hour, minute, todayStr, firstDow, daysInMonth } = clock;
  const cells = buildCalendarCells(firstDow, daysInMonth);
  const streakDates = buildStreakDates(todayStr, STREAK_DAYS);
  const statusMap = new Map(recentDayStatuses.map((s) => [s.date, s]));

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.bloom, ease: "easeOut" }}
      className="fixed z-30 select-none pointer-events-none"
      style={{ top: 16, right: 16, width: 232 }}
      aria-hidden="true"
    >
      <div
        style={{
          background: "rgba(255,255,255,0.10)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          border: "0.5px solid rgba(255,255,255,0.15)",
          borderRadius: 14,
          overflow: "hidden",
        }}
      >
        {/* Flip clock — replaces greeting */}
        <div
          style={{
            padding: "8px 12px 7px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderBottom: "0.5px solid rgba(255,255,255,0.07)",
          }}
        >
          <FlipClock hour={hour} minute={minute} />
        </div>

        {/* Date + Mini calendar */}
        <div style={{ display: "flex", padding: "10px 12px 8px", gap: 10, alignItems: "flex-start" }}>
          {/* Left: big day number + date text */}
          <div style={{ flexShrink: 0 }}>
            <div
              className="font-heading"
              style={{
                fontSize: 48,
                fontWeight: 300,
                color: "rgba(255,255,255,0.92)",
                lineHeight: 1,
              }}
            >
              {dayNum}
            </div>
            <div
              style={{
                fontSize: 10,
                color: "rgba(255,255,255,0.52)",
                marginTop: 4,
                lineHeight: 1.35,
              }}
            >
              {weekdayLong}
            </div>
            <div
              style={{
                fontSize: 9,
                color: "rgba(255,255,255,0.30)",
                marginTop: 1,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.02em",
              }}
            >
              Th{monthNum} · {yearNum}
            </div>
          </div>

          {/* Right: mini calendar grid */}
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Week header row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                gap: 1,
                marginBottom: 3,
              }}
            >
              {WEEK_LABELS.map((label) => (
                <div
                  key={label}
                  style={{
                    fontSize: 7,
                    color: "rgba(255,255,255,0.28)",
                    textAlign: "center",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {label}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(7, 1fr)",
                gap: 1,
              }}
            >
              {cells.map((cell, idx) => {
                const isToday = cell !== null && cell === dayNum;
                return (
                  <div
                    key={idx}
                    style={{
                      fontSize: 8,
                      textAlign: "center",
                      lineHeight: "15px",
                      borderRadius: 3,
                      color: isToday
                        ? "rgba(255,255,255,0.95)"
                        : "rgba(255,255,255,0.42)",
                      fontWeight: isToday ? 600 : 400,
                      background: isToday ? "rgba(255,255,255,0.18)" : "transparent",
                    }}
                  >
                    {cell ?? ""}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Focus Streak */}
        <div
          style={{
            borderTop: "0.5px solid rgba(255,255,255,0.07)",
            padding: "6px 12px 8px",
          }}
        >
          <div
            style={{
              fontSize: 8,
              color: "rgba(255,255,255,0.22)",
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.09em",
              marginBottom: 5,
            }}
          >
            FOCUS STREAK
          </div>
          <div style={{ display: "flex", gap: 4, flexWrap: "nowrap" }}>
            {streakDates.map((date) => {
              const status = statusMap.get(date);
              const isToday = date === todayStr;

              if (!status) {
                // No day record — empty ring
                return (
                  <div
                    key={date}
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      border: "0.5px solid rgba(255,255,255,0.10)",
                      flexShrink: 0,
                    }}
                  />
                );
              }

              if (status.reflected) {
                // Full ritual completed — gold filled dot
                return (
                  <div
                    key={date}
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      background: isToday
                        ? "rgba(215,185,100,1)"
                        : "rgba(215,185,100,0.78)",
                      boxShadow: isToday ? "0 0 6px rgba(215,185,100,0.45)" : "none",
                      flexShrink: 0,
                    }}
                  />
                );
              }

              // Day started but not reflected — gold ring
              return (
                <div
                  key={date}
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    border: "1.5px solid rgba(215,185,100,0.38)",
                    background: "rgba(215,185,100,0.08)",
                    flexShrink: 0,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
