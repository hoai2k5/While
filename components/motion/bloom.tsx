"use client";

import { motion, useReducedMotion } from "framer-motion";
import { spring, ease, duration } from "./tokens";

type BloomProps = {
  children: React.ReactNode;
  /** When true, triggers the bloom animation. Default: animates on mount. */
  active?: boolean;
  className?: string;
};

/**
 * Bloom — success-state wrapper. Plays a gentle scale pulse on mount/activation.
 * Reduced-motion users see an opacity pulse instead.
 */
export const Bloom = ({ children, active = true, className }: BloomProps) => {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      animate={
        active
          ? reduce
            ? { opacity: [1, 0.6, 1] }
            : { scale: [1, 1.08, 1], opacity: [1, 1, 1] }
          : { scale: 1, opacity: 1 }
      }
      transition={
        reduce
          ? { duration: duration.micro, ease: ease.calm }
          : { duration: duration.bloom, ease: ease.bloom }
      }
    >
      {children}
    </motion.div>
  );
};
