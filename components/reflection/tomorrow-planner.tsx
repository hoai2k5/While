"use client";

import { useRef, useState, useTransition } from "react";
import { createTomorrowTaskAction, deleteTomorrowTaskAction } from "@/server/actions/tasks";

type PlanTask = { id: string; title: string };

const ghostInput =
  "flex-1 bg-transparent focus:outline-none placeholder:text-white/35 text-sm leading-relaxed min-w-0";

const sectionLabel: React.CSSProperties = {
  display: "block",
  fontSize: "9px",
  letterSpacing: "0.1em",
  color: "var(--glass-text-muted)",
  fontWeight: 500,
  textTransform: "uppercase",
  fontFamily: "var(--font-mono)",
};

export const TomorrowPlanner = ({ initialTasks = [] }: { initialTasks?: PlanTask[] }) => {
  const [tasks, setTasks] = useState<PlanTask[]>(initialTasks);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const openAdd = () => {
    setAdding(true);
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const cancelAdd = () => {
    setAdding(false);
    setNewTitle("");
  };

  const confirmAdd = () => {
    const title = newTitle.trim();
    if (!title) { cancelAdd(); return; }

    setAdding(false);
    setNewTitle("");

    startTransition(async () => {
      const result = await createTomorrowTaskAction(title);
      if (result.ok) {
        setTasks((prev) => [...prev, { id: result.data.id, title: result.data.title }]);
      }
    });
  };

  const handleDelete = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    startTransition(async () => {
      await deleteTomorrowTaskAction(id);
    });
  };

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <span style={sectionLabel}>NGÀY MAI · KẾ HOẠCH</span>
        <button
          type="button"
          onClick={openAdd}
          disabled={isPending}
          aria-label="Thêm kế hoạch ngày mai"
          className="text-xs font-mono transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-accent rounded px-0.5"
          style={{ color: "var(--glass-text-muted)", opacity: 0.7 }}
        >
          ＋ Thêm
        </button>
      </div>

      {/* Task list */}
      {tasks.length > 0 && (
        <div className="space-y-1.5 mb-2">
          {tasks.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-2 group border-b border-white/10 pb-1"
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0 border"
                style={{ borderColor: "rgba(255,255,255,0.30)" }}
                aria-hidden="true"
              />
              <span
                className="flex-1 text-sm leading-snug text-shadow-soft min-w-0"
                style={{ color: "var(--glass-text)" }}
              >
                {t.title}
              </span>
              <button
                type="button"
                onClick={() => handleDelete(t.id)}
                aria-label={`Xoá: ${t.title}`}
                className="opacity-0 group-hover:opacity-50 hover:!opacity-100 transition-opacity flex-shrink-0 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent rounded"
                style={{ color: "var(--glass-text-muted)" }}
              >
                <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" aria-hidden="true">
                  <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {tasks.length === 0 && !adding && (
        <p
          className="text-sm italic mb-2"
          style={{ color: "rgba(255,255,255,0.30)" }}
        >
          Chưa có kế hoạch...
        </p>
      )}

      {/* Inline add form */}
      {adding && (
        <div className="flex items-center gap-2 border-b border-white/15 pb-1 mb-1">
          <input
            ref={inputRef}
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); confirmAdd(); }
              if (e.key === "Escape") { e.preventDefault(); cancelAdd(); }
            }}
            placeholder="Tên kế hoạch..."
            aria-label="Tên kế hoạch ngày mai"
            className={ghostInput}
            style={{ color: "var(--glass-text)" }}
          />
          <button
            type="button"
            onClick={confirmAdd}
            aria-label="Xác nhận"
            className="text-xs opacity-60 hover:opacity-100 transition-opacity focus-visible:ring-2 focus-visible:ring-accent rounded px-1"
            style={{ color: "var(--glass-text)" }}
          >
            ✓
          </button>
          <button
            type="button"
            onClick={cancelAdd}
            aria-label="Huỷ"
            className="text-xs opacity-40 hover:opacity-80 transition-opacity focus-visible:ring-2 focus-visible:ring-accent rounded px-1"
            style={{ color: "var(--glass-text-muted)" }}
          >
            ✗
          </button>
        </div>
      )}
    </section>
  );
};
