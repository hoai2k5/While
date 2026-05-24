"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Task } from "@/lib/db/schema/tasks";
import { createTaskAction, updateTaskAction } from "@/server/actions/tasks";

type TaskFormProps = {
  dayId?: string;
  slot?: 1 | 2 | 3;
  initialTask?: Task;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export const TaskForm = ({ dayId, slot, initialTask, onSuccess, onCancel }: TaskFormProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(initialTask?.title ?? "");
  const [description, setDescription] = useState(initialTask?.description ?? "");
  const [tagsInput, setTagsInput] = useState(initialTask?.tags.join(", ") ?? "");
  const [error, setError] = useState<string | null>(null);

  const isEdit = Boolean(initialTask);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Vui lòng nhập tên công việc");
      return;
    }
    setError(null);

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    startTransition(async () => {
      const result = isEdit
        ? await updateTaskAction(initialTask!.id, {
            title: title.trim(),
            description: description.trim() || undefined,
            tags,
          })
        : await createTaskAction({
            title: title.trim(),
            description: description.trim() || undefined,
            tags,
            dayId,
            slot,
          });

      if (result.ok) {
        router.refresh();
        onSuccess?.();
      } else {
        setError("Có lỗi xảy ra, vui lòng thử lại.");
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card p-5 space-y-4"
      noValidate
      aria-label={isEdit ? "Chỉnh sửa công việc" : "Thêm công việc mới"}
    >
      {/* Title */}
      <div className="space-y-1.5">
        <label htmlFor="task-title" className="text-sm text-muted">
          Tên công việc <span aria-hidden="true">*</span>
        </label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Việc quan trọng hôm nay là..."
          required
          autoFocus
          aria-describedby={error ? "task-form-error" : undefined}
          className="w-full font-heading text-xl bg-transparent border-b border-border focus:border-accent focus:outline-none placeholder:text-muted py-1.5 transition-colors"
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <label htmlFor="task-desc" className="text-sm text-muted">
          Mô tả (tuỳ chọn)
        </label>
        <textarea
          id="task-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ghi chú thêm nếu cần..."
          rows={2}
          className="w-full text-sm bg-transparent border-b border-border focus:border-accent focus:outline-none placeholder:text-muted py-1.5 transition-colors resize-none leading-relaxed"
        />
      </div>

      {/* Tags */}
      <div className="space-y-1.5">
        <label htmlFor="task-tags" className="text-sm text-muted">
          Nhãn (cách nhau bằng dấu phẩy)
        </label>
        <input
          id="task-tags"
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="công việc, dự án, cá nhân..."
          className="w-full font-mono text-sm bg-transparent border-b border-border focus:border-accent focus:outline-none placeholder:text-muted py-1.5 transition-colors"
        />
      </div>

      {/* Error */}
      {error && (
        <p id="task-form-error" role="alert" className="text-sm text-muted">
          ⚠ {error}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="text-sm text-muted hover:text-foreground transition-colors min-h-[44px] px-3 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 rounded"
          >
            Huỷ
          </button>
        )}
        <button
          type="submit"
          disabled={isPending || !title.trim()}
          className="text-sm bg-accent text-white px-4 py-2 rounded-lg min-h-[44px] hover:opacity-90 transition-opacity focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {isPending ? "Đang lưu..." : isEdit ? "Cập nhật" : "Thêm việc"}
        </button>
      </div>
    </form>
  );
};
