"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Subtask } from "@/lib/db/schema/subtasks";
import { addSubtaskAction, toggleSubtaskAction } from "@/server/actions/subtasks";
import { Fade } from "@/components/motion/fade";

type SubtaskListProps = {
  taskId: string;
  subtasks: Subtask[];
};

export const SubtaskList = ({ taskId, subtasks }: SubtaskListProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isExpanded, setIsExpanded] = useState(false);
  const [addTitle, setAddTitle] = useState("");

  const [optimistic, applyToggle] = useOptimistic(
    subtasks,
    (state: Subtask[], id: string) =>
      state.map((s) =>
        s.id === id
          ? { ...s, status: s.status === "done" ? ("todo" as const) : ("done" as const) }
          : s
      )
  );

  const doneCount = optimistic.filter((s) => s.status === "done").length;
  const total = optimistic.length;

  const handleToggle = (id: string) => {
    startTransition(async () => {
      applyToggle(id);
      await toggleSubtaskAction(id);
      router.refresh();
    });
  };

  const handleAdd = () => {
    const title = addTitle.trim();
    if (!title) return;
    setAddTitle("");
    startTransition(async () => {
      await addSubtaskAction({ taskId, title });
      router.refresh();
    });
  };

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setIsExpanded((v) => !v)}
        aria-expanded={isExpanded}
        className="flex items-center gap-1.5 text-xs font-mono text-muted hover:text-foreground transition-colors min-h-[44px] px-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded"
      >
        <svg
          viewBox="0 0 12 12"
          className={`w-3 h-3 transition-transform duration-150 ${isExpanded ? "rotate-90" : ""}`}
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
        {doneCount}/{total} việc nhỏ
      </button>

      <Fade show={isExpanded}>
        <div className="space-y-1 pt-1">
          {optimistic.map((sub) => (
            <label
              key={sub.id}
              className="flex items-center gap-2.5 cursor-pointer min-h-[44px] px-1 rounded"
            >
              <input
                type="checkbox"
                checked={sub.status === "done"}
                onChange={() => handleToggle(sub.id)}
                disabled={isPending}
                className="w-4 h-4 rounded border-border accent-success cursor-pointer focus-visible:ring-2 focus-visible:ring-accent"
              />
              <span
                className={`text-sm transition-colors ${
                  sub.status === "done" ? "line-through text-muted" : "text-foreground"
                }`}
              >
                {sub.title}
              </span>
            </label>
          ))}

          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={addTitle}
              onChange={(e) => setAddTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder="Thêm việc nhỏ..."
              aria-label="Tên việc nhỏ mới"
              className="flex-1 text-sm bg-transparent border-b border-border focus:border-accent focus:outline-none placeholder:text-muted py-1 transition-colors"
            />
            {addTitle.trim() && (
              <button
                type="button"
                onClick={handleAdd}
                disabled={isPending}
                className="text-xs text-accent hover:text-foreground transition-colors px-2 min-h-[44px] focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Thêm
              </button>
            )}
          </div>
        </div>
      </Fade>
    </div>
  );
};
