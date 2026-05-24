"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import type { Task } from "@/lib/db/schema/tasks";
import type { Subtask } from "@/lib/db/schema/subtasks";
import {
  createTaskAction,
  updateTaskAction,
  deleteTaskAction,
} from "@/server/actions/tasks";
import {
  addSubtaskAction,
  toggleSubtaskAction,
  deleteSubtaskAction,
} from "@/server/actions/subtasks";
import { spring } from "@/components/motion/tokens";
import { TimePicker } from "@/components/ui/time-picker";

export type ModalState =
  | { mode: "create" }
  | { mode: "edit"; task: Task; subtasks: Subtask[] };

type TaskEditModalProps = {
  modal: ModalState;
  dayId: string;
  todayStr: string;
  tagSuggestions: string[];
  onClose: () => void;
};

const dateToHHMM = (d: Date): string =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const hhmmToISO = (todayStr: string, hhmm: string): string =>
  new Date(`${todayStr}T${hhmm}:00`).toISOString();

export const TaskEditModal = ({ modal, dayId, todayStr, tagSuggestions, onClose }: TaskEditModalProps) => {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [isPending, startTransition] = useTransition();
  const titleRef = useRef<HTMLInputElement>(null);

  const isEdit = modal.mode === "edit";
  const task = isEdit ? modal.task : null;
  const initialSubtasks = isEdit ? modal.subtasks : [];

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  // Chip input state
  const [tags, setTags] = useState<string[]>(task?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [startTime, setStartTime] = useState(
    task?.timeBlockStart ? dateToHHMM(task.timeBlockStart) : "09:00"
  );
  const [endTime, setEndTime] = useState(
    task?.timeBlockEnd ? dateToHHMM(task.timeBlockEnd) : "10:00"
  );
  // showTimePicker = picker wheel is expanded; timeConfirmed = user has set a time block
  const [timeConfirmed, setTimeConfirmed] = useState(!!(task?.timeBlockStart));
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialSubtasks);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  const originalTitle = task?.title ?? "";
  const originalDesc = task?.description ?? "";
  const originalTagsStr = (task?.tags ?? []).join(",");
  const originalStart = task?.timeBlockStart ? dateToHHMM(task.timeBlockStart) : "09:00";
  const originalEnd = task?.timeBlockEnd ? dateToHHMM(task.timeBlockEnd) : "10:00";
  const originalShowTime = !!(task?.timeBlockStart);

  const isDirty =
    title !== originalTitle ||
    description !== originalDesc ||
    tags.join(",") !== originalTagsStr ||
    timeConfirmed !== originalShowTime ||
    (timeConfirmed && (startTime !== originalStart || endTime !== originalEnd));

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isDirty && isEdit) {
        if (!window.confirm("Bạn có thay đổi chưa lưu. Đóng không?")) return;
      }
      onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isDirty, isEdit, onClose]);

  const handleBackdropClick = () => {
    if (isDirty && isEdit) {
      if (!window.confirm("Bạn có thay đổi chưa lưu. Đóng không?")) return;
    }
    onClose();
  };

  const buildPayload = () => ({
    title: title.trim(),
    description: description.trim() || null,
    tags,
    timeBlockStart: timeConfirmed ? hhmmToISO(todayStr, startTime) : null,
    timeBlockEnd: timeConfirmed ? hhmmToISO(todayStr, endTime) : null,
  });

  // Chip input helpers
  const addTag = (raw: string) => {
    const val = raw.trim().toLowerCase();
    if (!val || tags.includes(val)) return;
    setTags((prev) => [...prev, val]);
    setTagInput("");
    setTagDropdownOpen(false);
  };

  const removeTag = (idx: number) => setTags((prev) => prev.filter((_, i) => i !== idx));

  const filteredSuggestions = tagSuggestions.filter(
    (s) => !tags.includes(s) && s.toLowerCase().includes(tagInput.toLowerCase())
  );

  const handleSave = () => {
    if (!title.trim()) {
      setError("Vui lòng nhập tên công việc.");
      return;
    }
    setError(null);
    const payload = buildPayload();
    startTransition(async () => {
      const result =
        isEdit && task
          ? await updateTaskAction(task.id, payload)
          : await createTaskAction({ ...payload, dayId, slot: undefined });
      if (result.ok) {
        router.refresh();
        onClose();
      } else {
        setError("Có lỗi xảy ra, vui lòng thử lại.");
      }
    });
  };

  const handleDelete = () => {
    if (!task) return;
    if (!window.confirm("Xoá công việc này?")) return;
    startTransition(async () => {
      await deleteTaskAction(task.id);
      router.refresh();
      onClose();
    });
  };

  const handleAddSubtask = () => {
    const t = newSubtaskTitle.trim();
    if (!t || !task) return;
    setNewSubtaskTitle("");
    startTransition(async () => {
      const result = await addSubtaskAction({ taskId: task.id, title: t });
      if (result.ok) {
        setSubtasks((prev) => [...prev, result.data]);
        router.refresh();
      }
    });
  };

  const handleToggleSubtask = (id: string) => {
    setSubtasks((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: s.status === "done" ? ("todo" as const) : ("done" as const) } : s
      )
    );
    startTransition(async () => {
      await toggleSubtaskAction(id);
      router.refresh();
    });
  };

  const handleDeleteSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
    startTransition(async () => {
      await deleteSubtaskAction(id);
      router.refresh();
    });
  };

  const inputBase =
    "w-full bg-transparent focus:outline-none placeholder:text-black/35 py-1.5 text-sm leading-relaxed";
  const hairline: React.CSSProperties = {
    borderBottom: "1px solid rgba(0,0,0,0.12)",
    color: "rgba(0,0,0,0.85)",
  };
  const labelClass = "font-mono text-[10px] text-black/45 uppercase tracking-[0.08em] mb-1 block";

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        onClick={handleBackdropClick}
        className="fixed inset-0 z-40"
        style={{ background: "rgba(0,0,0,0.38)", backdropFilter: "blur(4px)" }}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <motion.div
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
          transition={spring.snap}
          role="dialog"
          aria-modal="true"
          aria-label={isEdit ? "Chỉnh sửa công việc" : "Thêm công việc mới"}
          className="w-full max-w-[480px] pointer-events-auto rounded-2xl overflow-hidden modal-content"
          style={{
            background: "rgba(255,255,255,0.90)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255,255,255,0.40)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-5 pt-5 pb-3 border-b"
            style={{ borderColor: "rgba(0,0,0,0.07)" }}
          >
            <span className="font-mono text-[10px] text-black/45 uppercase tracking-[0.08em]">
              {isEdit ? "Chỉnh sửa" : "Thêm việc mới"}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-7 h-7 rounded-full flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity focus-visible:ring-2 focus-visible:ring-accent"
              style={{ background: "rgba(0,0,0,0.06)" }}
            >
              <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" aria-hidden="true">
                <path d="M3 3L13 13M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="px-5 pb-5 pt-4 space-y-4 max-h-[75vh] overflow-y-auto">
            {/* Title */}
            <input
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tên công việc..."
              aria-label="Tên công việc"
              className={`${inputBase} text-base font-medium`}
              style={hairline}
            />

            {/* Tags — chip input with autocomplete */}
            <div style={{ position: "relative" }}>
              <label className={labelClass}>Nhãn</label>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 5,
                  alignItems: "center",
                  ...hairline,
                  paddingBottom: 6,
                  minHeight: 32,
                }}
              >
                {tags.map((tag, i) => (
                  <span
                    key={tag}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      background: "rgba(0,0,0,0.07)",
                      borderRadius: 9999,
                      padding: "2px 8px",
                      fontSize: 12,
                      color: "rgba(0,0,0,0.65)",
                    }}
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(i)}
                      aria-label={`Xoá nhãn ${tag}`}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        fontSize: 10,
                        color: "rgba(0,0,0,0.35)",
                        padding: 0,
                        lineHeight: 1,
                      }}
                    >
                      ✕
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => { setTagInput(e.target.value); setTagDropdownOpen(true); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { e.preventDefault(); addTag(tagInput); }
                    if (e.key === "Backspace" && !tagInput && tags.length > 0) {
                      removeTag(tags.length - 1);
                    }
                    if (e.key === "Escape") setTagDropdownOpen(false);
                  }}
                  onFocus={() => setTagDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setTagDropdownOpen(false), 150)}
                  placeholder={tags.length === 0 ? "thêm nhãn..." : ""}
                  aria-label="Thêm nhãn"
                  style={{
                    border: "none",
                    background: "transparent",
                    fontSize: 12,
                    color: "rgba(0,0,0,0.70)",
                    outline: "none",
                    minWidth: 80,
                    padding: "2px 0",
                    flex: 1,
                  }}
                />
              </div>
              {/* Autocomplete dropdown */}
              {tagDropdownOpen && filteredSuggestions.length > 0 && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    background: "rgba(255,255,255,0.97)",
                    border: "1px solid rgba(0,0,0,0.10)",
                    borderRadius: 8,
                    boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
                    zIndex: 10,
                    overflow: "hidden",
                  }}
                >
                  {filteredSuggestions.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={() => addTag(s)}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        padding: "7px 12px",
                        fontSize: 12,
                        color: "rgba(0,0,0,0.70)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,0,0,0.04)"; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "none"; }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Time block — picker expands on demand, collapses to chip after confirm */}
            <div>
              {showTimePicker ? (
                // Expanded: show wheel pickers + confirm + remove
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={labelClass} style={{ marginBottom: 0 }}>Khung giờ</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowTimePicker(false);
                          setTimeConfirmed(true);
                        }}
                        className="text-xs font-medium opacity-60 hover:opacity-100 transition-opacity focus-visible:ring-2 focus-visible:ring-accent rounded"
                        aria-label="Xác nhận khung giờ"
                      >
                        ✓ Xong
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowTimePicker(false);
                          setTimeConfirmed(false);
                          setStartTime("09:00");
                          setEndTime("10:00");
                        }}
                        className="text-xs opacity-40 hover:opacity-80 transition-opacity focus-visible:ring-2 focus-visible:ring-accent rounded"
                        aria-label="Xoá khung giờ"
                      >
                        ✕ Xoá
                      </button>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <TimePicker value={startTime} onChange={setStartTime} label="Bắt đầu" />
                    <div className="flex items-center pt-10 text-muted flex-shrink-0">–</div>
                    <TimePicker value={endTime} onChange={setEndTime} label="Kết thúc" />
                  </div>
                </div>
              ) : timeConfirmed ? (
                // Collapsed chip: show selected time, click to re-expand
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTimePicker(true)}
                    className="flex items-center gap-1.5 opacity-70 hover:opacity-100 transition-opacity focus-visible:ring-2 focus-visible:ring-accent rounded-full px-2.5 py-1 text-xs"
                    style={{ background: "rgba(0,0,0,0.06)", fontFamily: "var(--font-mono)" }}
                    aria-label="Chỉnh khung giờ"
                  >
                    <svg viewBox="0 0 16 16" className="w-3 h-3 flex-shrink-0" fill="none" aria-hidden="true">
                      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M8 5V8.5L10 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                    {startTime} – {endTime}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimeConfirmed(false);
                      setStartTime("09:00");
                      setEndTime("10:00");
                    }}
                    className="text-xs opacity-30 hover:opacity-70 transition-opacity focus-visible:ring-2 focus-visible:ring-accent rounded"
                    aria-label="Xoá khung giờ"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                // No time set: show add button
                <button
                  type="button"
                  onClick={() => setShowTimePicker(true)}
                  className="text-sm opacity-40 hover:opacity-80 transition-opacity focus-visible:ring-2 focus-visible:ring-accent rounded flex items-center gap-1.5"
                >
                  <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="none" aria-hidden="true">
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M8 5V8.5L10 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                  Thêm khung giờ
                </button>
              )}
            </div>

            {/* Description */}
            <div>
              <label className={labelClass}>Mô tả (tuỳ chọn)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ghi chú thêm nếu cần..."
                rows={2}
                aria-label="Mô tả"
                className={`${inputBase} resize-none`}
                style={hairline}
              />
            </div>

            {/* Subtasks — edit mode only */}
            {isEdit && (
              <div>
                <label className={labelClass}>Việc nhỏ</label>
                <div className="space-y-1">
                  {subtasks.map((sub) => (
                    <div key={sub.id} className="flex items-center gap-2 group min-h-[32px]">
                      <button
                        type="button"
                        onClick={() => handleToggleSubtask(sub.id)}
                        className={`w-4 h-4 rounded flex-shrink-0 border flex items-center justify-center transition-colors focus-visible:ring-2 focus-visible:ring-accent ${
                          sub.status === "done"
                            ? "border-success bg-success/20"
                            : "border-muted hover:border-accent"
                        }`}
                        aria-label={sub.status === "done" ? "Đánh dấu chưa xong" : "Đánh dấu xong"}
                      >
                        {sub.status === "done" && (
                          <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 text-success" fill="none" aria-hidden="true">
                            <path
                              d="M1.5 5L4 7.5L8.5 2.5"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </button>
                      <span
                        className={`text-sm flex-1 leading-snug ${
                          sub.status === "done" ? "line-through opacity-40" : ""
                        }`}
                      >
                        {sub.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubtask(sub.id)}
                        aria-label="Xoá việc nhỏ"
                        className="opacity-0 group-hover:opacity-40 hover:!opacity-100 transition-opacity w-6 h-6 rounded flex items-center justify-center focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" aria-hidden="true">
                          <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  ))}

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSubtask();
                        }
                      }}
                      placeholder="Thêm việc nhỏ..."
                      aria-label="Thêm việc nhỏ"
                      className={`${inputBase} flex-1`}
                      style={hairline}
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtask}
                      disabled={!newSubtaskTitle.trim()}
                      aria-label="Thêm việc nhỏ"
                      className="flex-shrink-0 w-6 h-6 rounded flex items-center justify-center opacity-40 hover:opacity-90 disabled:opacity-20 transition-opacity focus-visible:ring-2 focus-visible:ring-accent"
                      style={{ background: "rgba(0,0,0,0.06)", fontSize: 14 }}
                    >
                      ＋
                    </button>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-sm opacity-60">
                ⚠ {error}
              </p>
            )}

            {/* Footer */}
            <div
              className="flex items-center justify-between pt-1 border-t"
              style={{ borderColor: "rgba(0,0,0,0.07)" }}
            >
              <div>
                {isEdit && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isPending}
                    className="text-sm opacity-40 hover:opacity-80 hover:text-red-500 transition-all focus-visible:ring-2 focus-visible:ring-accent rounded px-1 py-2 min-h-[44px]"
                  >
                    Xoá task
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isPending}
                  className="text-sm opacity-50 hover:opacity-80 transition-opacity px-3 min-h-[44px] rounded-lg focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isPending || !title.trim()}
                  className="text-sm bg-accent text-white px-4 py-2 rounded-lg min-h-[44px] hover:opacity-90 transition-opacity disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent"
                >
                  {isPending ? "Đang lưu..." : "Lưu"}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
};
