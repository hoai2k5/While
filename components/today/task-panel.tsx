"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { spring } from "@/components/motion/tokens";
import { Icon } from "@/components/ui/icon";
import type { Task } from "@/lib/db/schema/tasks";
import type { Subtask } from "@/lib/db/schema/subtasks";
import {
  completeTaskAction,
  createTaskAction,
  deferTaskAction,
  reorderTasksAction,
  updateTaskPriorityAction,
} from "@/server/actions/tasks";
import { TaskEditModal, type ModalState } from "@/components/task/task-edit-modal";

type TodayTask = Task & { subtasks: Subtask[] };

type Props = {
  dayId: string;
  todayStr: string;
  timezone: string;
  todayTasks: TodayTask[];
  backlogTasks: Task[];
  tagSuggestions: string[];
};

const STORAGE_KEY = "while:task-panel-collapsed";

const formatTime = (date: Date | null, timezone: string): string => {
  if (!date) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: timezone,
  }).format(date);
};

// ── Shared row content ────────────────────────────────────────────────────────
// Extracted so both static and sortable variants render identically.

type RowContentProps = {
  task: TodayTask;
  done: boolean;
  isPriority: boolean;
  timezone: string;
  isDragging?: boolean;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement>;
  onToggle: () => void;
  onEdit: () => void;
  onTogglePriority: () => void;
};

const RowContent = ({
  task,
  done,
  isPriority,
  timezone,
  isDragging = false,
  dragHandleProps,
  onToggle,
  onEdit,
  onTogglePriority,
}: RowContentProps) => (
  <>
    {/* Drag handle — only rendered when sortable (client-side) */}
    {dragHandleProps ? (
      <button
        type="button"
        tabIndex={-1}
        aria-label="Kéo để sắp xếp"
        style={{
          fontSize: 11,
          color: isDragging ? "rgba(215,170,60,0.5)" : "rgba(255,255,255,0.14)",
          cursor: isDragging ? "grabbing" : "grab",
          padding: "0 2px",
          background: "none",
          border: "none",
          flexShrink: 0,
          letterSpacing: -1,
          lineHeight: 1,
          display: "flex",
          alignItems: "center",
        }}
        {...dragHandleProps}
      >
        ⠿
      </button>
    ) : (
      // Spacer to keep layout aligned on SSR
      <span style={{ width: 15, flexShrink: 0 }} aria-hidden="true" />
    )}

    {/* Checkbox */}
    <button
      type="button"
      onClick={onToggle}
      className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
      style={{
        width: 13,
        height: 13,
        borderRadius: 2,
        border: `1.5px solid rgba(215,170,60,${done ? "0.6" : isPriority ? "0.35" : "0.2"})`,
        background: done ? "rgba(215,170,60,0.2)" : "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        flexShrink: 0,
        padding: 0,
      }}
      aria-label={done ? "Đánh dấu chưa xong" : "Đánh dấu đã xong"}
    >
      {done && (
        <svg width="8" height="6" viewBox="0 0 8 6" fill="none" aria-hidden="true">
          <path
            d="M1 3L3 5L7 1"
            stroke="rgba(215,170,60,0.9)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>

    {/* Star — priority toggle button */}
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onTogglePriority(); }}
      aria-label={isPriority ? "Bỏ ưu tiên" : "Đánh dấu ưu tiên"}
      aria-pressed={isPriority}
      className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
      style={{
        fontSize: 10,
        color: "rgba(215,170,60,0.65)",
        flexShrink: 0,
        width: 12,
        textAlign: "center",
        opacity: isPriority ? 1 : 0.2,
        background: "none",
        border: "none",
        cursor: "pointer",
        lineHeight: 1,
        padding: 0,
        transition: "opacity 0.15s",
      }}
    >
      ★
    </button>

    {/* Time */}
    <span
      style={{
        fontSize: 10,
        fontFamily: "var(--font-mono)",
        color: "rgba(255,255,255,0.30)",
        flexShrink: 0,
        width: 34,
      }}
    >
      {formatTime(task.timeBlockStart ?? null, timezone)}
    </span>

    {/* Title */}
    <span
      style={{
        fontSize: 13,
        color: done
          ? "rgba(255,255,255,0.30)"
          : isPriority
            ? "rgba(255,255,255,0.88)"
            : "rgba(255,255,255,0.62)",
        textDecoration: done ? "line-through" : "none",
        flex: 1,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        lineHeight: 1.3,
      }}
    >
      {task.title}
    </span>

    {/* Edit */}
    <button
      type="button"
      onClick={onEdit}
      className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
      style={{
        fontSize: 11,
        color: "rgba(255,255,255,0.22)",
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: "2px",
        display: "flex",
        alignItems: "center",
        flexShrink: 0,
      }}
      aria-label={`Chỉnh sửa: ${task.title}`}
    >
      <Icon name="angle-right" size={10} />
    </button>
  </>
);

// ── Row wrapper styles (shared) ───────────────────────────────────────────────

const rowBaseStyle = (isDragging: boolean): React.CSSProperties => ({
  display: "flex",
  alignItems: "center",
  gap: 6,
  padding: "7px 10px 7px 8px",
  minHeight: 40,
  background: isDragging ? "rgba(215,170,60,0.05)" : "transparent",
  ...(isDragging
    ? { border: "0.5px dashed rgba(215,170,60,0.25)", borderRadius: 6 }
    : { borderBottom: "0.5px solid rgba(255,255,255,0.04)" }),
});

// ── StaticTaskPanelRow — SSR / no DndContext needed ───────────────────────────

type RowProps = {
  task: TodayTask;
  timezone: string;
  isPriority: boolean;
  onEdit: (task: TodayTask) => void;
  onTogglePriority: (taskId: string, current: "high" | "normal") => void;
};

const StaticTaskPanelRow = ({ task, timezone, isPriority, onEdit, onTogglePriority }: RowProps) => {
  const [done, setDone] = useState(task.status === "done");
  const router = useRouter();
  const [, startTransition] = useTransition();

  useEffect(() => {
    setDone(task.status === "done");
  }, [task.status]);

  const handleToggle = () => {
    setDone((v) => !v);
    startTransition(async () => {
      await completeTaskAction(task.id);
      router.refresh();
    });
  };

  return (
    <div style={rowBaseStyle(false)}>
      <RowContent
        task={task}
        done={done}
        isPriority={isPriority}
        timezone={timezone}
        onToggle={handleToggle}
        onEdit={() => onEdit(task)}
        onTogglePriority={() => onTogglePriority(task.id, task.priority)}
      />
    </div>
  );
};

// ── SortableTaskPanelRow — client-only, must be inside SortableContext ────────

const SortableTaskPanelRow = ({ task, timezone, isPriority, onEdit, onTogglePriority }: RowProps) => {
  const [done, setDone] = useState(task.status === "done");
  const router = useRouter();
  const [, startTransition] = useTransition();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  useEffect(() => {
    setDone(task.status === "done");
  }, [task.status]);

  const handleToggle = () => {
    setDone((v) => !v);
    startTransition(async () => {
      await completeTaskAction(task.id);
      router.refresh();
    });
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...rowBaseStyle(isDragging),
        transform: CSS.Transform.toString(transform),
        transition,
        position: "relative",
        zIndex: isDragging ? 10 : "auto",
        opacity: isDragging ? 0.85 : 1,
      }}
    >
      <RowContent
        task={task}
        done={done}
        isPriority={isPriority}
        timezone={timezone}
        isDragging={isDragging}
        dragHandleProps={{ ...listeners, ...attributes } as React.HTMLAttributes<HTMLButtonElement>}
        onToggle={handleToggle}
        onEdit={() => onEdit(task)}
        onTogglePriority={() => onTogglePriority(task.id, task.priority)}
      />
    </div>
  );
};

// ── BacklogSection — droppable zone for deferred today tasks ─────────────────

const BACKLOG_DROPPABLE_ID = "backlog-zone";

type BacklogSectionProps = {
  tasks: TodayTask[];
  collapsed: boolean;
  onToggle: () => void;
  onRestore: (taskId: string) => void;
};

const BacklogSection = ({ tasks, collapsed, onToggle, onRestore }: BacklogSectionProps) => {
  const { isOver, setNodeRef } = useDroppable({ id: BACKLOG_DROPPABLE_ID });

  return (
    <div ref={setNodeRef}>
      {/* Header — also acts as drop zone hint */}
      <button
        type="button"
        onClick={onToggle}
        className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: 5,
          padding: "5px 12px",
          borderTop: `0.5px solid ${isOver ? "rgba(215,170,60,0.30)" : "rgba(255,255,255,0.06)"}`,
          borderRight: "none",
          borderBottom: "none",
          borderLeft: "none",
          background: isOver ? "rgba(215,170,60,0.05)" : "transparent",
          cursor: "pointer",
          transition: "background 0.15s",
          textAlign: "left",
        }}
        aria-label={collapsed ? "Mở rộng backlog" : "Thu gọn backlog"}
        aria-expanded={!collapsed}
      >
        <span
          style={{
            fontSize: 9,
            color: isOver ? "rgba(215,170,60,0.65)" : "rgba(255,255,255,0.25)",
            fontFamily: "var(--font-mono)",
            letterSpacing: "0.08em",
            transition: "color 0.15s",
          }}
        >
          {collapsed ? "▸" : "▾"} BACKLOG{tasks.length > 0 ? ` (${tasks.length})` : ""}
        </span>
        {isOver && (
          <span
            style={{
              fontSize: 9,
              color: "rgba(215,170,60,0.45)",
              fontFamily: "var(--font-mono)",
              marginLeft: "auto",
            }}
          >
            thả để ẩn ↓
          </span>
        )}
      </button>

      {/* Deferred task rows */}
      {!collapsed && (
        <>
          {tasks.map((task) => (
            <div
              key={task.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 10px 6px 20px",
                borderBottom: "0.5px solid rgba(255,255,255,0.03)",
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  color: "rgba(255,255,255,0.30)",
                  flex: 1,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontStyle: "italic",
                }}
              >
                {task.title}
              </span>
              <button
                type="button"
                onClick={() => onRestore(task.id)}
                className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
                style={{
                  fontSize: 9,
                  color: "rgba(215,170,60,0.45)",
                  fontFamily: "var(--font-mono)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "2px 4px",
                  flexShrink: 0,
                  letterSpacing: "0.04em",
                }}
                aria-label={`Khôi phục "${task.title}" về hôm nay`}
              >
                ↑ hôm nay
              </button>
            </div>
          ))}
          {tasks.length === 0 && (
            <div
              style={{
                padding: "8px 20px",
                fontSize: 10,
                color: "rgba(255,255,255,0.18)",
                fontStyle: "italic",
              }}
            >
              Kéo task xuống đây để ẩn tạm...
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ── TaskPanel ─────────────────────────────────────────────────────────────────

export const TaskPanel = ({ dayId, todayStr, timezone, todayTasks, backlogTasks, tagSuggestions }: Props) => {
  const reduce = useReducedMotion();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [asPriority, setAsPriority] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [priorityGuardVisible, setPriorityGuardVisible] = useState(false);
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);

  // Only mount DndContext client-side to avoid dnd-kit ID hydration mismatch
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Restore collapsed state
  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === "1") setCollapsed(true);
  }, []);

  const activeTasks = todayTasks.filter((t) => t.status !== "deferred");
  const deferredFromToday = todayTasks.filter((t) => t.status === "deferred");

  // Local order + priority state — only used when mounted (drag-and-drop)
  const [localTasks, setLocalTasks] = useState<TodayTask[]>(activeTasks);
  const [localDeferredTasks, setLocalDeferredTasks] = useState<TodayTask[]>(deferredFromToday);
  const [backlogCollapsed, setBacklogCollapsed] = useState(true);

  // Track task IDs to know when server data actually changed (not just reference)
  const prevTaskIdsRef = useRef<string>("");
  useEffect(() => {
    // Bug 2 fix: include fields that change via edit modal (tags, title, priority)
    // so localTasks refreshes after those edits without needing status/sortOrder to change
    const ids = activeTasks
      .map((t) => [t.id, t.status, t.sortOrder, t.priority, t.title, (t.tags ?? []).join("|")].join(":"))
      .join(",");
    const deferredIds = deferredFromToday.map((t) => t.id + t.status).join(",");
    const combined = ids + "|" + deferredIds;
    if (combined !== prevTaskIdsRef.current) {
      prevTaskIdsRef.current = combined;
      setLocalTasks(activeTasks);
      setLocalDeferredTasks(deferredFromToday);
    }
  });

  // Derived counts — use localTasks when mounted so optimistic priority updates are reflected
  const activeLocalTasks = mounted ? localTasks : activeTasks;
  const priorityTasks = activeLocalTasks.filter((t) => t.priority === "high");
  const doneCount = activeLocalTasks.filter((t) => t.status === "done").length;
  const canAddPriority = priorityTasks.length < 3;

  const toggle = () =>
    setCollapsed((v) => {
      const next = !v;
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      return next;
    });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeIsToday = localTasks.some((t) => t.id === activeId);
    const overIsBacklog =
      overId === BACKLOG_DROPPABLE_ID || localDeferredTasks.some((t) => t.id === overId);

    // Cross-zone: today → backlog (defer optimistically)
    if (activeIsToday && overIsBacklog) {
      const task = localTasks.find((t) => t.id === activeId);
      if (!task) return;
      setLocalTasks((prev) => prev.filter((t) => t.id !== activeId));
      setLocalDeferredTasks((prev) => [{ ...task, status: "deferred" }, ...prev]);
      setBacklogCollapsed(false);
      deferTaskAction(activeId).catch(console.error);
      return;
    }

    // Same-zone reorder (today only)
    if (activeIsToday && !overIsBacklog && activeId !== overId) {
      const oldIndex = localTasks.findIndex((t) => t.id === activeId);
      const newIndex = localTasks.findIndex((t) => t.id === overId);
      if (oldIndex === -1 || newIndex === -1) return;
      const reordered = arrayMove(localTasks, oldIndex, newIndex);
      setLocalTasks(reordered);
      reorderTasksAction(reordered.map((t) => t.id)).catch(console.error);
    }
  };

  // Restore a deferred task back to active (optimistic)
  const handleRestore = (taskId: string) => {
    const task = localDeferredTasks.find((t) => t.id === taskId);
    if (!task) return;
    // Bug 1 fix: if task was high-priority but limit is already reached, downgrade it
    const needsDowngrade = task.priority === "high" && priorityTasks.length >= 3;
    const restoredPriority: "high" | "normal" = needsDowngrade ? "normal" : task.priority;
    setLocalDeferredTasks((prev) => prev.filter((t) => t.id !== taskId));
    setLocalTasks((prev) => [...prev, { ...task, status: "todo", priority: restoredPriority }]);
    deferTaskAction(taskId).catch(console.error);
    if (needsDowngrade) {
      updateTaskPriorityAction(taskId, "normal").catch(console.error);
    }
  };

  // Detect overflow in task list to show/hide gradient fade
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const check = () => setHasOverflow(el.scrollHeight > el.clientHeight + 4);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    el.addEventListener("scroll", check);
    return () => { observer.disconnect(); el.removeEventListener("scroll", check); };
  }, [localTasks.length]);

  const handleTogglePriority = (taskId: string, current: "high" | "normal") => {
    const next: "high" | "normal" = current === "high" ? "normal" : "high";
    // Guard: can't promote if already 3 high priority tasks
    if (next === "high" && priorityTasks.length >= 3) {
      setPriorityGuardVisible(true);
      setTimeout(() => setPriorityGuardVisible(false), 1500);
      return;
    }
    // Optimistic update
    setLocalTasks((prev) =>
      prev.map((t) => t.id === taskId ? { ...t, priority: next } : t)
    );
    startTransition(async () => {
      const result = await updateTaskPriorityAction(taskId, next);
      if (!result.ok) {
        console.error("[TaskPanel] Priority update failed:", result.error);
        // Rollback on failure
        setLocalTasks((prev) =>
          prev.map((t) => t.id === taskId ? { ...t, priority: current } : t)
        );
      }
    });
  };

  const handleQuickAdd = () => {
    const title = newTitle.trim();
    if (!title) return;
    startTransition(async () => {
      const result = await createTaskAction({
        title,
        dayId,
        priority: asPriority ? "high" : "normal",
        status: "todo",
      });
      if (result.ok) {
        setNewTitle("");
        setAsPriority(false);
        setAddedFeedback(true);
        setTimeout(() => setAddedFeedback(false), 1500);
        router.refresh();
      } else {
        console.error("[TaskPanel] Quick add failed:", result.error);
      }
    });
  };

  // Task list — switches between static (SSR) and sortable (client)
  const taskList = mounted ? localTasks : activeTasks;

  return (
    <>
      <div
        style={{
          position: "fixed",
          bottom: 16,
          left: "calc(var(--sidebar-w, 52px) + 12px)",
          zIndex: 30,
          width: 290,
          transition: "left 0.3s cubic-bezier(0.4,0,0.2,1)",
        }}
      >
        <AnimatePresence mode="wait">
          {collapsed ? (
            // ── Pill ──────────────────────────────────────────────────────────
            <motion.button
              key="pill"
              type="button"
              onClick={toggle}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? {} : { opacity: 0, y: 4 }}
              transition={spring.soft}
              className="flex items-center gap-2 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
              style={{
                background: "rgba(18,14,8,0.75)",
                border: "0.5px solid rgba(215,170,60,0.25)",
                borderRadius: 20,
                padding: "7px 16px",
                color: "rgba(255,255,255,0.72)",
                fontSize: 12,
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.04em",
                cursor: "pointer",
              }}
              aria-label="Mở bảng việc hôm nay"
            >
              <span style={{ color: "rgba(215,170,60,0.65)", display: "flex", alignItems: "center" }}>
                <Icon name="clipboard-list" size={13} />
              </span>
              <span>
                {doneCount}/{activeTasks.length}&nbsp;★{priorityTasks.length}&nbsp;mở ↓
              </span>
            </motion.button>
          ) : (
            // ── Panel ─────────────────────────────────────────────────────────
            <motion.div
              key="panel"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? {} : { opacity: 0, y: 8 }}
              transition={spring.soft}
              style={{
                background: "rgba(18,14,8,0.88)",
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                border: "0.5px solid rgba(215,170,60,0.22)",
                borderRadius: 10,
                overflow: "hidden",
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px 8px",
                  borderBottom: "0.5px solid rgba(255,255,255,0.07)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span
                    style={{
                      fontSize: 11,
                      letterSpacing: "0.1em",
                      color: "rgba(215,170,60,0.65)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    VIỆC HÔM NAY
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: "rgba(255,255,255,0.3)",
                      fontFamily: "var(--font-mono)",
                      background: "rgba(255,255,255,0.06)",
                      borderRadius: 8,
                      padding: "1px 6px",
                    }}
                  >
                    {doneCount} / {activeTasks.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggle}
                  className="focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:outline-none"
                  style={{
                    fontSize: 11,
                    color: "rgba(255,255,255,0.35)",
                    fontFamily: "var(--font-mono)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "0 2px",
                  }}
                  aria-label="Thu gọn bảng việc"
                >
                  thu gọn ↑
                </button>
              </div>

              {/* Task list — max 380px, scrollable, gradient fade when overflow */}
              <div style={{ position: "relative" }}>
                <div
                  ref={listRef}
                  style={{ maxHeight: 380, overflowY: "auto" }}
                  className="scrollbar-none"
                >
                {mounted ? (
                  // Client: full drag-and-drop
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={localTasks.map((t) => t.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {localTasks.map((task) => (
                        <SortableTaskPanelRow
                          key={task.id}
                          task={task}
                          timezone={timezone}
                          isPriority={task.priority === "high"}
                          onEdit={(t) =>
                            setModal({ mode: "edit", task: t, subtasks: t.subtasks })
                          }
                          onTogglePriority={handleTogglePriority}
                        />
                      ))}
                    </SortableContext>
                    <BacklogSection
                      tasks={localDeferredTasks}
                      collapsed={backlogCollapsed}
                      onToggle={() => setBacklogCollapsed((v) => !v)}
                      onRestore={handleRestore}
                    />
                  </DndContext>
                ) : (
                  // SSR / before hydration: static list, no DndContext
                  activeTasks.map((task) => (
                    <StaticTaskPanelRow
                      key={task.id}
                      task={task}
                      timezone={timezone}
                      isPriority={task.priority === "high"}
                      onEdit={(t) =>
                        setModal({ mode: "edit", task: t, subtasks: t.subtasks })
                      }
                      onTogglePriority={handleTogglePriority}
                    />
                  ))
                )}

                {taskList.length === 0 && (
                  <div
                    style={{
                      padding: "14px 12px",
                      fontSize: 12,
                      color: "rgba(255,255,255,0.25)",
                      fontStyle: "italic",
                    }}
                  >
                    Chưa có việc hôm nay...
                  </div>
                )}
                </div>{/* end scrollable inner */}

                {/* Gradient fade — visible only when list overflows */}
                {hasOverflow && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: 48,
                      background: "linear-gradient(to bottom, transparent, rgba(18,14,8,0.88))",
                      pointerEvents: "none",
                    }}
                  />
                )}
              </div>{/* end position:relative wrapper */}

              {/* Real backlog count (tasks with no dayId) */}
              {backlogTasks.length > 0 && (
                <div
                  style={{
                    padding: "3px 12px 4px",
                    borderTop: "0.5px solid rgba(255,255,255,0.04)",
                    fontSize: 9,
                    color: "rgba(255,255,255,0.20)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  + {backlogTasks.length} chưa lên lịch
                </div>
              )}

              {/* Footer — quick add */}
              <div
                style={{
                  padding: "8px 12px 10px",
                  borderTop: "0.5px solid rgba(255,255,255,0.05)",
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    marginBottom: 6,
                    cursor: canAddPriority ? "pointer" : "default",
                    fontSize: 10,
                    color: canAddPriority
                      ? "rgba(215,170,60,0.50)"
                      : "rgba(255,255,255,0.20)",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={asPriority}
                    disabled={!canAddPriority}
                    onChange={(e) => setAsPriority(e.target.checked)}
                    style={{
                      accentColor: "rgba(215,170,60,0.8)",
                      width: 11,
                      height: 11,
                      cursor: canAddPriority ? "pointer" : "not-allowed",
                    }}
                  />
                  {priorityGuardVisible
                    ? "★ Đủ 3 rồi!"
                    : canAddPriority
                      ? "Thêm vào ưu tiên hôm nay"
                      : "Đã đủ 3 việc ưu tiên"}
                </label>

                <AnimatePresence mode="wait">
                  {addedFeedback ? (
                    <motion.div
                      key="feedback"
                      initial={reduce ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? {} : { opacity: 0 }}
                      transition={spring.soft}
                      style={{
                        fontSize: 11,
                        color: "rgba(215,170,60,0.75)",
                        fontFamily: "var(--font-mono)",
                        padding: "8px 10px",
                        textAlign: "center",
                        letterSpacing: "0.04em",
                      }}
                    >
                      ✓ Đã thêm
                    </motion.div>
                  ) : (
                    <motion.input
                      key="input"
                      ref={inputRef}
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleQuickAdd();
                        }
                      }}
                      placeholder="+ Thêm việc hôm nay..."
                      aria-label="Thêm việc mới"
                      style={{
                        width: "100%",
                        background: "rgba(255,255,255,0.04)",
                        border: "0.5px solid rgba(215,170,60,0.15)",
                        borderRadius: 6,
                        color: "rgba(255,255,255,0.6)",
                        fontSize: 13,
                        padding: "8px 10px",
                        outline: "none",
                        fontFamily: "var(--font-body)",
                        fontStyle: "italic",
                        boxSizing: "border-box",
                      }}
                    />
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {modal && (
          <TaskEditModal
            key="task-panel-modal"
            modal={modal}
            dayId={dayId}
            todayStr={todayStr}
            tagSuggestions={tagSuggestions}
            onClose={() => {
              setModal(null);
              router.refresh();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
};
