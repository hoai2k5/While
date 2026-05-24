"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { GradientBackground } from "./gradient-background";

type Props = {
  themePack: "sunrise_sunset" | "four_seasons" | "landscape";
  timezone: string;
};

export const VideoBackground = ({ themePack, timezone }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasError, setHasError] = useState(false);
  const reducedMotion = useReducedMotion();

  // Pause video when the browser tab is hidden to save CPU
  useEffect(() => {
    const handleVisibility = () => {
      const video = videoRef.current;
      if (!video) return;
      if (document.hidden) {
        video.pause();
      } else if (!reducedMotion && !hasError) {
        video.play().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [reducedMotion, hasError]);

  // Pause immediately when reduced motion is preferred
  useEffect(() => {
    if (reducedMotion && videoRef.current) {
      videoRef.current.pause();
    }
  }, [reducedMotion]);

  // Fallback: gradient background when video fails or reduced motion active
  if (hasError || reducedMotion) {
    return <GradientBackground themePack={themePack} timezone={timezone} />;
  }

  return (
    <>
      {/* Full-viewport video layer */}
      <div className="fixed inset-0 -z-20 overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          onError={() => setHasError(true)}
          style={{ willChange: "transform" }}
          className="absolute inset-0 h-full w-full object-cover"
        >
          {/* WebM VP9 — smallest, best quality for modern browsers */}
          <source src="/videos/background.webm" type="video/webm" />
          {/* MP4 H.264 — Safari fallback */}
          <source src="/videos/background.mp4" type="video/mp4" />
        </video>
      </div>

      {/* Subtle gradient overlay for text readability — top and bottom shadow only */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.06) 0%, transparent 40%, rgba(0,0,0,0.10) 100%)",
        }}
      />
    </>
  );
};
