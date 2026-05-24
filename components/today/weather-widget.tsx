"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { duration } from "@/components/motion/tokens";

type WeatherData = {
  temp: number;
  code: number;
};

const WeatherIcon = ({ code }: { code: number }) => {
  if (code === 0) {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 inline-block" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="3" fill="currentColor" />
        <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.22 3.22l1.41 1.41M11.37 11.37l1.41 1.41M11.37 4.63l1.41-1.41M3.22 12.78l1.41-1.41" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (code <= 3) {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 inline-block" fill="none" aria-hidden="true">
        <circle cx="5.5" cy="7" r="2.5" fill="currentColor" opacity="0.7" />
        <path d="M11 11H4a3 3 0 010-6 3 3 0 015.83-1A2.5 2.5 0 0111 6.5a2.5 2.5 0 010 4.5z" fill="currentColor" />
      </svg>
    );
  }
  if (code <= 48) {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 inline-block" fill="none" aria-hidden="true">
        <path d="M11 11H4a3 3 0 010-6 3 3 0 015.83-1A2.5 2.5 0 0111 6.5a2.5 2.5 0 010 4.5z" fill="currentColor" />
        <path d="M5 13l-0.5 2M8 13l-0.5 2M11 13l-0.5 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.6" />
      </svg>
    );
  }
  if (code <= 82) {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 inline-block" fill="none" aria-hidden="true">
        <path d="M11 10H4a3 3 0 010-6 3 3 0 015.83-1A2.5 2.5 0 0111 5.5a2.5 2.5 0 010 4.5z" fill="currentColor" />
        <path d="M5 12l-1 3M8 12l-1 3M11 12l-1 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 inline-block" fill="none" aria-hidden="true">
      <path d="M11 9H4a3 3 0 010-6 3 3 0 015.83-1A2.5 2.5 0 0111 4.5a2.5 2.5 0 010 4.5z" fill="currentColor" />
      <path d="M7 11l-2 5h3l-2 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const getWeatherLabel = (code: number): string => {
  if (code === 0) return "Quang đãng";
  if (code <= 3) return "Ít mây";
  if (code <= 48) return "Sương mù";
  if (code <= 67) return "Mưa nhỏ";
  if (code <= 77) return "Tuyết";
  if (code <= 82) return "Mưa rào";
  return "Giông bão";
};

export const WeatherWidget = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const res = await fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=10.8231&longitude=106.6297&current=temperature_2m,weathercode&timezone=Asia%2FHo_Chi_Minh",
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = await res.json() as {
          current?: { temperature_2m?: number; weathercode?: number };
        };
        const temp = json.current?.temperature_2m;
        const code = json.current?.weathercode;
        if (typeof temp === "number" && typeof code === "number") {
          setWeather({ temp: Math.round(temp), code });
        }
      } catch {
        // silently fail — weather is optional
      }
    };
    fetchWeather();
  }, []);

  if (!weather) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: duration.bloom, ease: "easeOut" }}
      className="fixed top-5 right-5 z-30 select-none pointer-events-none"
      aria-hidden="true"
    >
      <p
        className="font-body flex items-center gap-1.5"
        style={{
          fontSize: "12px",
          color: "rgba(255,255,255,0.75)",
          textShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }}
      >
        <WeatherIcon code={weather.code} />
        <span>{weather.temp}° · {getWeatherLabel(weather.code)}</span>
      </p>
    </motion.div>
  );
};
