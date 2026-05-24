"use client";

import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import { ease, duration } from "./tokens";

type FadeProps = {
  children: React.ReactNode;
  /** Controls mount/unmount visibility. Animates in when true, out when false. */
  show?: boolean;
  /** Delay in seconds before the fade-in starts. */
  delay?: number;
  className?: string;
};

/**
 * Fade — general-purpose enter/exit wrapper.
 * Reduced-motion users get an instant visibility switch (no opacity tween).
 */
export const Fade = ({ children, show = true, delay = 0, className }: FadeProps) => {
  const reduce = useReducedMotion();

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className={className}
          initial={{ opacity: reduce ? 1 : 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: reduce ? 1 : 0 }}
          transition={{
            duration: reduce ? 0 : duration.normal,
            delay: reduce ? 0 : delay,
            ease: ease.calm,
          }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
