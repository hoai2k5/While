"use client";

import type { Task } from "@/lib/db/schema/tasks";
import type { Subtask } from "@/lib/db/schema/subtasks";
import { TaskCard } from "./task-card";

type TaskSlotProps = {
  slot: 1 | 2 | 3;
  dayId: string;
  task?: Task;
  subtasks?: Subtask[];
  onEdit: (task: Task, subtasks: Subtask[]) => void;
  onCreate: () => void;
};

const SLOT_LABELS: Record<1 | 2 | 3, string> = {
  1: "Việc quan trọng thứ 1",
  2: "Việc quan trọng thứ 2",
  3: "Việc quan trọng thứ 3",
};

export const TaskSlot = ({
  slot,
  dayId: _dayId,
  task,
  subtasks = [],
  onEdit,
  onCreate,
}: TaskSlotProps) => {
  if (task) {
    return <TaskCard task={task} subtasks={subtasks} onEdit={onEdit} />;
  }

  return (
    <button
      type="button"
      onClick={onCreate}
      aria-label={`Thêm ${SLOT_LABELS[slot]}`}
      className="w-full flex items-center gap-3.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 group"
      style={{
        minHeight: "72px",
        padding: "16px 18px",
        border: "1.5px dashed rgba(255,255,255,0.25)",
        borderRadius: "16px",
        background: "transparent",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.40)";
        (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.04)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.25)";
        (e.currentTarget as HTMLButtonElement).style.background = "transparent";
      }}
    >
      {/* Plus icon */}
      <span
        className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors group-hover:bg-white/10"
        style={{
          border: "1.5px dashed rgba(255,255,255,0.28)",
          background: "rgba(255,255,255,0.06)",
        }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" style={{ color: "var(--glass-text-muted)" }}>
          <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>

      {/* Text */}
      <span className="flex flex-col gap-0.5">
        <span
          className="text-[14px] text-shadow-soft leading-tight"
          style={{ color: "rgba(255,255,255,0.60)" }}
        >
          ＋ {SLOT_LABELS[slot]}
        </span>
        <span
          className="text-[11px] italic leading-none"
          style={{ color: "rgba(255,255,255,0.35)" }}
        >
          Nhấn để thêm
        </span>
      </span>
    </button>
  );
};
