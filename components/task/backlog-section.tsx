"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Task } from "@/lib/db/schema/tasks";
import { updateTaskAction } from "@/server/actions/tasks";

type BacklogSectionProps = {
  dayId: string;
  tasks: Task[];
  onEdit: (task: Task) => void;
};

export const BacklogSection = ({ dayId, tasks, onEdit }: BacklogSectionProps) => {
  const [expanded, setExpanded] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  if (tasks.length === 0) return null;

  const handleAddToToday = (taskId: string) => {
    startTransition(async () => {
      await updateTaskAction(taskId, { dayId });
      router.refresh();
    });
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex items-center gap-2 text-xs font-mono text-muted hover:text-foreground transition-colors px-1 min-h-[36px] focus-visible:ring-2 focus-visible:ring-accent rounded"
      >
        <svg
          viewBox="0 0 12 12"
          className={`w-3 h-3 transition-transform duration-150 ${expanded ? "rotate-90" : ""}`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 2L8 6L4 10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Backlog · {tasks.length} việc
      </button>

      {expanded && (
        <div className="space-y-1.5 pl-1">
          {tasks.map((task) => (
            <div key={task.id} className="flex items-center gap-2 group">
              <button
                type="button"
                onClick={() => onEdit(task)}
                className="flex-1 text-left glass-card px-3 py-2.5 text-sm text-foreground text-shadow-soft hover:bg-white/5 transition-colors focus-visible:ring-2 focus-visible:ring-accent min-w-0"
              >
                <span className="block truncate">{task.title}</span>
                {task.tags.length > 0 && (
                  <span className="text-xs text-muted font-mono mt-0.5 block">
                    {task.tags.join(", ")}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleAddToToday(task.id)}
                disabled={isPending}
                aria-label={`Thêm vào hôm nay: ${task.title}`}
                className="flex-shrink-0 text-xs font-mono opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent rounded px-2 py-1 min-h-[36px] disabled:opacity-30"
                style={{ color: "var(--glass-text-muted)" }}
              >
                → Hôm nay
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
