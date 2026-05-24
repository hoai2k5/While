"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { getHourInTimezone } from "@/lib/time";
import { duration } from "@/components/motion/tokens";

type Props = {
  themePack: "sunrise_sunset" | "four_seasons" | "landscape";
  timezone: string;
};

type GradientStop = { from: string; to: string };

/**
 * Maps hour (0–23) to gradient stops for the sunrise_sunset pack.
 */
const getGradientForHour = (hour: number): GradientStop => {
  if (hour >= 5 && hour < 8) {
    // Bình minh — peach + lavender
    return { from: "#FFDAB9", to: "#E6E6FA" };
  }
  if (hour >= 8 && hour < 12) {
    // Sáng — sky blue + warm white
    return { from: "#87CEEB", to: "#FFFEF7" };
  }
  if (hour >= 12 && hour < 16) {
    // Trưa — pale gold + sage
    return { from: "#FFD79A", to: "#B2C2A8" };
  }
  if (hour >= 16 && hour < 19) {
    // Hoàng hôn — coral + apricot
    return { from: "#FF7F6B", to: "#FBCEB1" };
  }
  if (hour >= 19) {
    // Đêm — indigo + deep violet
    return { from: "#4B0082", to: "#1A0033" };
  }
  // Khuya (0–5) — midnight blue + slate
  return { from: "#191970", to: "#708090" };
};

/**
 * Renders the animated full-screen background gradient.
 *
 * For sunrise_sunset: reads the hour every 60s and transitions between
 * time-of-day gradient stops. The gradient color transition uses a long CSS
 * transition (60s linear) so the shift is imperceptible — like a real sunset.
 * Framer Motion can't interpolate CSS gradient strings, so CSS transition
 * handles the color and we keep the component in the tree for structure.
 *
 * For other packs: CSS variables (--gradient-from / --gradient-to) set by
 * globals.css on the data-theme element drive the gradient statically.
 *
 * Does NOT set data-theme — that is ThemeProvider's job.
 */
export const GradientBackground = ({ themePack, timezone }: Props) => {
  const shouldReduceMotion = useReducedMotion();

  // Always declare hooks before any conditional returns
  const [gradient, setGradient] = useState<GradientStop>(() =>
    getGradientForHour(0),
  );

  useEffect(() => {
    // Only the sunrise_sunset pack updates dynamically by hour
    if (themePack !== "sunrise_sunset") return;

    const update = () => {
      const hour = getHourInTimezone(timezone);
      setGradient(getGradientForHour(hour));
    };

    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [themePack, timezone]);

  // Non-sunrise_sunset: let CSS variables from globals.css do all the work
  if (themePack !== "sunrise_sunset") {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(135deg, var(--gradient-from) 0%, var(--gradient-to) 100%)",
          opacity: 0.35,
        }}
      />
    );
  }

  // Reduced motion: show gradient but skip the slow transition
  if (shouldReduceMotion) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, ${gradient.from} 0%, ${gradient.to} 100%)`,
          opacity: 0.35,
        }}
      />
    );
  }

  // Default: gradient color transitions slowly via CSS (60s linear) so the
  // shift between time-of-day palettes feels like an actual natural drift.
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none"
      style={{
        background: `linear-gradient(135deg, ${gradient.from} 0%, ${gradient.to} 100%)`,
        // duration.gradient is 60 — the transition is imperceptible in real time
        transition: `background ${duration.gradient}s linear`,
        opacity: 0.35,
      }}
    />
  );
};
