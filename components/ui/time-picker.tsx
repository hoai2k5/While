"use client";

import { useCallback, useEffect, useRef } from "react";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00","05","10","15","20","25","30","35","40","45","50","55"];
const ITEM_H = 36;
const VISIBLE = 5;
const PAD = Math.floor(VISIBLE / 2) * ITEM_H; // 72px — allows first/last item to center-snap

type ScrollColumnProps = {
  values: string[];
  selected: string;
  onChange: (v: string) => void;
};

const ScrollColumn = ({ values, selected, onChange }: ScrollColumnProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isExternalUpdate = useRef(false);

  useEffect(() => {
    if (!ref.current) return;
    const idx = values.indexOf(selected);
    if (idx === -1) return;
    isExternalUpdate.current = true;
    ref.current.scrollTop = idx * ITEM_H;
    setTimeout(() => { isExternalUpdate.current = false; }, 100);
  }, [selected, values]);

  const handleScroll = useCallback(() => {
    if (!ref.current || isExternalUpdate.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!ref.current) return;
      const idx = Math.round(ref.current.scrollTop / ITEM_H);
      const clamped = Math.max(0, Math.min(values.length - 1, idx));
      if (values[clamped] !== selected) {
        onChange(values[clamped]);
      }
    }, 80);
  }, [values, selected, onChange]);

  return (
    <div
      className="relative flex-1"
      style={{
        height: VISIBLE * ITEM_H,
        maskImage: "linear-gradient(to bottom, transparent, black 28%, black 72%, transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent, black 28%, black 72%, transparent)",
      }}
    >
      {/* Selected row highlight */}
      <div
        className="absolute inset-x-0 pointer-events-none z-10"
        style={{
          top: PAD,
          height: ITEM_H,
          background: "rgba(0,0,0,0.06)",
          borderTop: "1px solid rgba(0,0,0,0.08)",
          borderBottom: "1px solid rgba(0,0,0,0.08)",
        }}
        aria-hidden="true"
      />

      <div
        ref={ref}
        onScroll={handleScroll}
        onWheel={(e) => e.stopPropagation()}
        className="h-full overflow-y-scroll scroll-hidden"
        style={{ scrollSnapType: "y mandatory" }}
      >
        <div style={{ height: PAD }} aria-hidden="true" />

        {values.map((v) => {
          const isSelected = v === selected;
          return (
            <div
              key={v}
              style={{
                height: ITEM_H,
                scrollSnapAlign: "center",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <span
                style={{
                  color: isSelected ? "var(--glass-text)" : "var(--glass-text-muted)",
                  fontSize: isSelected ? "16px" : "13px",
                  fontFamily: "var(--font-mono)",
                  fontWeight: isSelected ? 600 : 400,
                  transition: "color 0.12s ease, font-size 0.12s ease",
                }}
              >
                {v}
              </span>
            </div>
          );
        })}

        <div style={{ height: PAD }} aria-hidden="true" />
      </div>
    </div>
  );
};

export type TimePickerProps = {
  value: string; // "HH:MM"
  onChange: (value: string) => void;
  label?: string;
};

export const TimePicker = ({ value, onChange, label }: TimePickerProps) => {
  const parts = value ? value.split(":") : [];
  const hh = parts[0] ?? "09";
  const rawMm = parts[1] ?? "00";
  // Snap to nearest valid 5-min increment
  const snappedMm = MINUTES.includes(rawMm)
    ? rawMm
    : MINUTES.reduce((prev, cur) =>
        Math.abs(Number(cur) - Number(rawMm)) < Math.abs(Number(prev) - Number(rawMm)) ? cur : prev
      );

  const handleHour = useCallback(
    (h: string) => onChange(`${h}:${snappedMm}`),
    [snappedMm, onChange]
  );

  const handleMinute = useCallback(
    (m: string) => onChange(`${hh}:${m}`),
    [hh, onChange]
  );

  return (
    <div>
      {label && (
        <span
          className="block mb-2"
          style={{
            fontSize: "10px",
            letterSpacing: "0.08em",
            color: "var(--glass-text-muted)",
            fontWeight: 500,
            textTransform: "uppercase",
            fontFamily: "var(--font-mono)",
          }}
        >
          {label}
        </span>
      )}

      <div
        className="flex items-stretch rounded-xl overflow-hidden"
        style={{
          background: "rgba(0,0,0,0.04)",
          border: "1px solid rgba(0,0,0,0.10)",
        }}
      >
        <ScrollColumn values={HOURS} selected={hh} onChange={handleHour} />

        <div
          className="flex items-center justify-center flex-shrink-0"
          style={{
            width: 20,
            color: "var(--glass-text-muted)",
            fontFamily: "var(--font-mono)",
            fontSize: "15px",
          }}
          aria-hidden="true"
        >
          :
        </div>

        <ScrollColumn values={MINUTES} selected={snappedMm} onChange={handleMinute} />
      </div>
    </div>
  );
};
