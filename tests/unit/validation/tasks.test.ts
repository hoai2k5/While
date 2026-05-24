import { describe, expect, it } from "vitest";
import {
  assignSlotSchema,
  subtaskCreateSchema,
  subtaskUpdateSchema,
  taskCreateSchema,
  taskUpdateSchema,
} from "@/lib/validation/tasks";

describe("taskCreateSchema", () => {
  it("accepts a minimal valid task", () => {
    const result = taskCreateSchema.safeParse({ title: "Viết báo cáo" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("todo");
      expect(result.data.tags).toEqual([]);
    }
  });

  it("accepts a fully populated task", () => {
    const result = taskCreateSchema.safeParse({
      title: "Họp nhóm",
      description: "Họp review sprint",
      dayId: "some-day-id",
      slot: 2,
      timeBlockStart: "2026-05-14T09:00:00+07:00",
      timeBlockEnd: "2026-05-14T10:00:00+07:00",
      tags: ["work", "meeting"],
      status: "todo",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty title", () => {
    const result = taskCreateSchema.safeParse({ title: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        "Tên công việc không được để trống"
      );
    }
  });

  it("rejects invalid slot (4)", () => {
    const result = taskCreateSchema.safeParse({ title: "Task", slot: 4 });
    expect(result.success).toBe(false);
  });

  it("rejects slot 0", () => {
    const result = taskCreateSchema.safeParse({ title: "Task", slot: 0 });
    expect(result.success).toBe(false);
  });

  it("accepts slot null (backlog) when not provided", () => {
    const result = taskCreateSchema.safeParse({ title: "Task" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.slot).toBeUndefined();
    }
  });

  it("rejects more than 10 tags", () => {
    const result = taskCreateSchema.safeParse({
      title: "Task",
      tags: Array.from({ length: 11 }, (_, i) => `tag${i}`),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Tối đa 10 nhãn");
    }
  });

  it("rejects invalid status", () => {
    const result = taskCreateSchema.safeParse({
      title: "Task",
      status: "in_progress",
    });
    expect(result.success).toBe(false);
  });
});

describe("taskUpdateSchema", () => {
  it("accepts empty object (all optional)", () => {
    const result = taskUpdateSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts partial update", () => {
    const result = taskUpdateSchema.safeParse({ status: "done" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("done");
    }
  });

  it("accepts null to clear slot", () => {
    const result = taskUpdateSchema.safeParse({ slot: null });
    expect(result.success).toBe(true);
  });

  it("rejects invalid status", () => {
    const result = taskUpdateSchema.safeParse({ status: "unknown" });
    expect(result.success).toBe(false);
  });
});

describe("assignSlotSchema", () => {
  it("accepts valid slot assignment", () => {
    const result = assignSlotSchema.safeParse({
      taskId: "task-abc",
      slot: 1,
      dayId: "day-xyz",
    });
    expect(result.success).toBe(true);
  });

  it("accepts null slot (remove from today)", () => {
    const result = assignSlotSchema.safeParse({
      taskId: "task-abc",
      slot: null,
      dayId: "day-xyz",
    });
    expect(result.success).toBe(true);
  });

  it("rejects slot 4", () => {
    const result = assignSlotSchema.safeParse({
      taskId: "task-abc",
      slot: 4,
      dayId: "day-xyz",
    });
    expect(result.success).toBe(false);
  });
});

describe("subtaskCreateSchema", () => {
  it("accepts valid subtask", () => {
    const result = subtaskCreateSchema.safeParse({
      taskId: "task-abc",
      title: "Viết test",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.order).toBe(0);
    }
  });

  it("rejects empty title", () => {
    const result = subtaskCreateSchema.safeParse({
      taskId: "task-abc",
      title: "",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        "Tên việc nhỏ không được để trống"
      );
    }
  });
});

describe("subtaskUpdateSchema", () => {
  it("accepts partial update", () => {
    const result = subtaskUpdateSchema.safeParse({ status: "done" });
    expect(result.success).toBe(true);
  });

  it("rejects invalid status", () => {
    const result = subtaskUpdateSchema.safeParse({ status: "deferred" });
    expect(result.success).toBe(false);
  });
});
