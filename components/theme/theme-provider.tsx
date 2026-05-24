"use client";

import { useEffect } from "react";
import { VideoBackground } from "./video-background";

type Props = {
  themePack: "sunrise_sunset" | "four_seasons" | "landscape";
  themeVariant?: string | null;
  timezone: string;
  children: React.ReactNode;
};

/**
 * Maps a calendar month (1–12) to a season string for the four_seasons pack.
 * Southern hemisphere users would invert this — deferred to a future setting.
 */
const getSeasonForMonth = (month: number): string => {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter"; // 12, 1, 2
};

/**
 * Maps internal themePack names (underscore) to CSS data-theme attribute values (hyphen).
 * CSS selectors in globals.css use the hyphenated form.
 */
const themePackToDataTheme: Record<Props["themePack"], string> = {
  sunrise_sunset: "sunrise-sunset",
  four_seasons: "four-seasons",
  landscape: "landscape",
};

export const ThemeProvider = ({
  themePack,
  themeVariant,
  timezone,
  children,
}: Props) => {
  useEffect(() => {
    const html = document.documentElement;

    // Set data-theme
    html.setAttribute("data-theme", themePackToDataTheme[themePack]);

    // Clear pack-specific attributes first to avoid stale values
    html.removeAttribute("data-season");
    html.removeAttribute("data-variant");

    if (themePack === "four_seasons") {
      // Derive season from current month in the user's timezone
      const month = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        month: "numeric",
      })
        .formatToParts(new Date())
        .find((p) => p.type === "month");

      const monthNumber = month ? parseInt(month.value, 10) : new Date().getMonth() + 1;
      html.setAttribute("data-season", getSeasonForMonth(monthNumber));
    }

    if (themePack === "landscape" && themeVariant) {
      html.setAttribute("data-variant", themeVariant);
    }
  }, [themePack, themeVariant, timezone]);

  return (
    <>
      <VideoBackground themePack={themePack} timezone={timezone} />
      {children}
    </>
  );
};
