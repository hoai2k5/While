"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import type { Task } from "@/lib/db/schema/tasks";
import type { Subtask } from "@/lib/db/schema/subtasks";
import { completeTaskAction, updateTaskPriorityAction } from "@/server/actions/tasks";
import { toggleSubtaskAction } from "@/server/actions/subtasks";
import { Bloom } from "@/components/motion/bloom";
import { spring } from "@/components/motion/tokens";

type TaskCardProps = {
  task: Task;
  subtasks: Subtask[];
  onEdit: (task: Task, subtasks: Subtask[]) => void;
  onPriorityWarning?: () => void;
  highCount?: number;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
  isDragging?: boolean;
  slotLabel?: string;
};

const dateToHHMM = (d: Date): string =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg
    viewBox="0 0 16 16"
    className="w-3.5 h-3.5"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth={filled ? 0 : 1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M8 1l1.9 3.8L14 5.7l-3 2.9.7 4.1L8 10.5l-3.7 2.2.7-4.1-3-2.9 4.1-.9z" />
  </svg>
);

const DragHandleIcon = () => (
  <svg viewBox="0 0 10 16" className="w-2.5 h-4" fill="currentColor" aria-hidden="true">
    <circle cx="3" cy="3" r="1.2" />
    <circle cx="7" cy="3" r="1.2" />
    <circle cx="3" cy="8" r="1.2" />
    <circle cx="7" cy="8" r="1.2" />
    <circle cx="3" cy="13" r="1.2" />
    <circle cx="7" cy="13" r="1.2" />
  </svg>
);

export const TaskCard = ({
  task,
  subtasks,
  onEdit,
  onPriorityWarning,
  highCount = 0,
  dragHandleProps,
  isDragging = false,
  slotLabel,
}: TaskCardProps) => {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [isPending, startTransition] = useTransition();
  const [done, setDone] = useState(task.status === "done");
  const [bloom, setBloom] = useState(false);
  const [priority, setPriority] = useState(task.priority);

  const [optimisticSubtasks] = useOptimistic(
    subtasks,
    (state: Subtask[], id: string) =>
      state.map((s) =>
        s.id === id
          ? { ...s, status: s.status === "done" ? ("todo" as const) : ("done" as const) }
          : s
      )
  );

  const handleComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPending) return;
    const nextDone = !done;
    setDone(nextDone);
    if (nextDone && !reduce) {
      setBloom(true);
      setTimeout(() => setBloom(false), 700);
    }
    startTransition(async () => {
      await completeTaskAction(task.id);
      router.refresh();
    });
  };

  const handlePriorityToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPending) return;
    if (priority === "normal" && highCount >= 3) {
      onPriorityWarning?.();
      return;
    }
    const next = priority === "high" ? "normal" : "high";
    setPriority(next);
    startTransition(async () => {
      await updateTaskPriorityAction(task.id, next);
      router.refresh();
    });
  };

  const timeLabel = task.timeBlockStart
    ? task.timeBlockEnd
      ? `${dateToHHMM(task.timeBlockStart)} – ${dateToHHMM(task.timeBlockEnd)}`
      : dateToHHMM(task.timeBlockStart)
    : null;

  const isHigh = priority === "high";
  const pendingSubtasks = optimisticSubtasks.filter((s) => s.status !== "done").length;
  const totalSubtasks = optimisticSubtasks.length;

  return (
    <Bloom active={bloom}>
      <motion.div
        animate={isDragging ? (reduce ? { opacity: 0.6 } : { opacity: 0.6, scale: 1.02 }) : { opacity: 1, scale: 1 }}
        transition={spring.soft}
        className="group"
        style={{ position: "relative" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 48,
            gap: 8,
            padding: "0 10px 0 6px",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
            opacity: done ? 0.5 : 1,
            transition: "opacity 0.2s ease",
          }}
        >
          {/* Slot label (priority tasks only) */}
          {slotLabel && (
            <span
              aria-hidden="true"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                letterSpacing: "0.04em",
                color: done ? "rgba(255,255,255,0.18)" : "rgba(255, 210, 80, 0.65)",
                flexShrink: 0,
                width: 20,
                textAlign: "center",
              }}
            >
              {slotLabel}
            </span>
          )}

          {/* Drag handle — only when sortable */}
          {dragHandleProps && (
            <div
              {...dragHandleProps}
              style={{
                flexShrink: 0,
                color: "rgba(255,255,255,0.28)",
                cursor: "grab",
                display: "flex",
                alignItems: "center",
                padding: "0 2px",
                opacity: 0,
                transition: "opacity 0.15s ease",
                userSelect: "none",
              }}
              className="group-hover:!opacity-100"
              aria-hidden="true"
            >
              <DragHandleIcon />
            </div>
          )}

          {/* Square checkbox */}
          <button
            type="button"
            onClick={handleComplete}
            disabled={isPending}
            aria-label={done ? "Đánh dấu chưa xong" : "Đánh dấu hoàn thành"}
            style={{
              flexShrink: 0,
              width: 16,
              height: 16,
              borderRadius: 4,
              border: done ? "none" : "1.5px solid rgba(255,255,255,0.40)",
              background: done ? "var(--color-success)" : "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
            className="focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          >
            {done && (
              <svg viewBox="0 0 10 10" style={{ width: 9, height: 9, color: "white" }} fill="none" aria-hidden="true">
                <path d="M1.5 5L4 7.5L8.5 2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>

          {/* Time + Title row — click opens modal */}
          <button
            type="button"
            onClick={() => onEdit(task, subtasks)}
            aria-label={`Chỉnh sửa: ${task.title}`}
            className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none rounded"
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            {timeLabel && (
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  color: done ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.48)",
                  flexShrink: 0,
                  letterSpacing: "0.02em",
                }}
              >
                {timeLabel}
              </span>
            )}

            <span
              style={{
                fontSize: 14,
                fontWeight: done ? 400 : 500,
                color: done ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.88)",
                textDecoration: done ? "line-through" : "none",
                textShadow: "0 1px 2px rgba(0,0,0,0.15)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                flex: 1,
                minWidth: 0,
              }}
            >
              {task.title}
            </span>

            {/* Subtask count badge */}
            {totalSubtasks > 0 && !done && (
              <span
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  color: "rgba(255,255,255,0.38)",
                  flexShrink: 0,
                }}
              >
                {totalSubtasks - pendingSubtasks}/{totalSubtasks}
              </span>
            )}
          </button>

          {/* Priority star */}
          {!done && (
            <button
              type="button"
              onClick={handlePriorityToggle}
              aria-label={isHigh ? "Bỏ ưu tiên" : "Đánh dấu ưu tiên"}
              style={{
                flexShrink: 0,
                color: isHigh ? "rgba(255, 210, 80, 0.90)" : "rgba(255,255,255,0.22)",
                transition: "color 0.15s ease, opacity 0.15s ease",
                opacity: isHigh ? 1 : 0,
                background: "none",
                border: "none",
                padding: "0 2px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
              }}
              className="group-hover:!opacity-100 focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none rounded"
            >
              <StarIcon filled={isHigh} />
            </button>
          )}
        </div>
      </motion.div>
    </Bloom>
  );
};
