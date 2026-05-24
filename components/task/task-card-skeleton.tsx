"use client";

import { Fade } from "@/components/motion/fade";

export const TaskCardSkeleton = () => (
  <Fade show>
    <div className="glass-card p-5 space-y-3 animate-pulse" aria-hidden="true">
      <div className="flex items-start gap-3">
        <div className="mt-1 w-5 h-5 rounded-full bg-surface-2 flex-shrink-0" />
        <div className="flex-1 space-y-2 pt-0.5">
          <div className="h-5 bg-surface-2 rounded w-3/4" />
          <div className="h-4 bg-surface-2 rounded w-1/2" />
        </div>
      </div>
      <div className="pl-8 space-y-1.5">
        <div className="h-3 bg-surface-2 rounded w-full" />
        <div className="h-3 bg-surface-2 rounded w-4/5" />
      </div>
      <div className="pl-8 flex gap-1.5">
        <div className="h-5 bg-surface-2 rounded-full w-16" />
        <div className="h-5 bg-surface-2 rounded-full w-12" />
      </div>
    </div>
  </Fade>
);
