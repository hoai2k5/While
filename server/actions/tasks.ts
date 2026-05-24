"use server";

import { and, count, eq, isNotNull, ne } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks } from "@/lib/db/schema/tasks";
import { users } from "@/lib/db/schema/users";
import { auth } from "@/lib/auth";
import {
  assignSlotSchema,
  taskCreateSchema,
  taskPrioritySchema,
  taskUpdateSchema,
} from "@/lib/validation/tasks";
import { getTodayDate, getTodayInTimezone, dateToDateString } from "@/lib/time";
import { getOrCreateToday } from "@/lib/db/queries/days";

export const createTaskAction = async (input: unknown) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const parsed = taskCreateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid_input", issues: parsed.error.issues };
  }

  const { title, description, dayId, slot, timeBlockStart, timeBlockEnd, tags, status, priority } =
    parsed.data;

  const [task] = await db
    .insert(tasks)
    .values({
      userId: session.user.id,
      title,
      description,
      dayId,
      slot,
      priority,
      timeBlockStart: timeBlockStart ? new Date(timeBlockStart) : null,
      timeBlockEnd: timeBlockEnd ? new Date(timeBlockEnd) : null,
      tags,
      status,
    })
    .returning();

  return { ok: true as const, data: task };
};

export const updateTaskAction = async (taskId: string, input: unknown) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const parsed = taskUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid_input", issues: parsed.error.issues };
  }

  const { timeBlockStart, timeBlockEnd, ...rest } = parsed.data;

  const updates: Record<string, unknown> = { ...rest };
  if (timeBlockStart !== undefined) {
    updates.timeBlockStart = timeBlockStart ? new Date(timeBlockStart) : null;
  }
  if (timeBlockEnd !== undefined) {
    updates.timeBlockEnd = timeBlockEnd ? new Date(timeBlockEnd) : null;
  }

  if (Object.keys(updates).length === 0) {
    return { ok: false as const, error: "no_fields" };
  }

  const [task] = await db
    .update(tasks)
    .set(updates)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .returning();

  if (!task) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: task };
};

export const completeTaskAction = async (taskId: string) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const [current] = await db
    .select({ status: tasks.status })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)));

  if (!current) return { ok: false as const, error: "not_found" };

  const newStatus = current.status === "done" ? "todo" : "done";
  const [updated] = await db
    .update(tasks)
    .set({ status: newStatus, completedAt: newStatus === "done" ? new Date() : null })
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .returning();

  if (!updated) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: updated };
};

export const deleteTaskAction = async (taskId: string) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const [deleted] = await db
    .delete(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .returning({ id: tasks.id });

  if (!deleted) return { ok: false as const, error: "not_found" };
  return { ok: true as const };
};

// ---------------------------------------------------------------------------
// carryOverTaskAction
// decision "carry"   → creates a new task for tomorrow, marks original deferred
// decision "backlog" → detaches task from day/slot so it lives in the backlog
// decision "drop"    → marks original deferred (will not appear again)
// ---------------------------------------------------------------------------
export const carryOverTaskAction = async (
  taskId: string,
  decision: "carry" | "backlog" | "drop"
) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const userId = session.user.id;

  const [original] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .limit(1);

  if (!original) return { ok: false as const, error: "not_found" };

  if (decision === "drop") {
    await db
      .update(tasks)
      .set({ status: "deferred" })
      .where(eq(tasks.id, taskId));
    return { ok: true as const };
  }

  if (decision === "backlog") {
    await db
      .update(tasks)
      .set({ dayId: null, slot: null })
      .where(eq(tasks.id, taskId));
    return { ok: true as const };
  }

  // "carry": create tomorrow's task, mark original deferred
  const [user] = await db
    .select({ timezone: users.timezone })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const timezone = user?.timezone ?? "Asia/Ho_Chi_Minh";
  const todayDate = getTodayDate(timezone);
  const tomorrowDate = new Date(todayDate.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = dateToDateString(tomorrowDate);

  const tomorrowDay = await getOrCreateToday(userId, tomorrowStr);

  await db.insert(tasks).values({
    userId,
    title: original.title,
    description: original.description,
    tags: original.tags,
    dayId: tomorrowDay.id,
    slot: null,
    status: "todo",
    carriedFromDayId: original.dayId,
  });

  await db
    .update(tasks)
    .set({ status: "deferred" })
    .where(eq(tasks.id, taskId));

  return { ok: true as const };
};

export const updateTaskPriorityAction = async (taskId: string, priority: unknown) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const parsed = taskPrioritySchema.safeParse(priority);
  if (!parsed.success) return { ok: false as const, error: "invalid_input" };

  const [task] = await db
    .update(tasks)
    .set({ priority: parsed.data })
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .returning();

  if (!task) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: task };
};

export const createTomorrowTaskAction = async (title: string) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const trimmed = title.trim();
  if (!trimmed) return { ok: false as const, error: "invalid_input" };

  const userId = session.user.id;

  const [user] = await db
    .select({ timezone: users.timezone })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const timezone = user?.timezone ?? "Asia/Ho_Chi_Minh";
  const todayStr = getTodayInTimezone(timezone);
  const todayDate = getTodayDate(timezone);
  const tomorrowDate = new Date(todayDate.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowStr = dateToDateString(tomorrowDate);

  // Prevent planning for a day already past (shouldn't happen, but guard it)
  if (tomorrowStr <= todayStr) return { ok: false as const, error: "invalid_date" };

  const tomorrowDay = await getOrCreateToday(userId, tomorrowStr);

  const [task] = await db
    .insert(tasks)
    .values({
      userId,
      title: trimmed,
      dayId: tomorrowDay.id,
      slot: null,
      priority: "normal",
      status: "todo",
    })
    .returning();

  return { ok: true as const, data: task };
};

export const reorderTasksAction = async (orderedIds: string[]) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const userId = session.user.id;

  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return { ok: false as const, error: "invalid_input" };
  }

  await db.transaction(async (tx) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await tx
        .update(tasks)
        .set({ sortOrder: i })
        .where(and(eq(tasks.id, orderedIds[i]), eq(tasks.userId, userId)));
    }
  });

  return { ok: true as const };
};

// Toggle a task between active (todo) and deferred state.
// Used by TaskPanel drag-to-backlog and "↑ hôm nay" restore.
export const deferTaskAction = async (taskId: string) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const [current] = await db
    .select({ status: tasks.status })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)));

  if (!current) return { ok: false as const, error: "not_found" };

  const newStatus = current.status === "deferred" ? "todo" : "deferred";
  const [updated] = await db
    .update(tasks)
    .set({ status: newStatus })
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .returning();

  if (!updated) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: updated };
};

export const deleteTomorrowTaskAction = async (taskId: string) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const [deleted] = await db
    .delete(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .returning({ id: tasks.id });

  if (!deleted) return { ok: false as const, error: "not_found" };
  return { ok: true as const };
};

// Enforces the 3-task-per-day hard limit.
// Counts how many OTHER tasks in the same day already have a slot.
// If that count is already 3 and the new slot is non-null, reject.
export const assignTaskToSlotAction = async (input: unknown) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const parsed = assignSlotSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid_input", issues: parsed.error.issues };
  }

  const { taskId, slot, dayId } = parsed.data;

  if (slot !== null) {
    const [row] = await db
      .select({ count: count() })
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, session.user.id),
          eq(tasks.dayId, dayId),
          isNotNull(tasks.slot),
          ne(tasks.id, taskId)
        )
      );

    if ((row?.count ?? 0) >= 3) {
      return { ok: false as const, error: "slot_limit_reached" };
    }
  }

  const [task] = await db
    .update(tasks)
    .set({ slot, dayId })
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .returning();

  if (!task) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: task };
};
