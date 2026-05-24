"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { subtasks } from "@/lib/db/schema/subtasks";
import { tasks } from "@/lib/db/schema/tasks";
import { auth } from "@/lib/auth";
import { subtaskCreateSchema, subtaskUpdateSchema } from "@/lib/validation/tasks";

// Verifies a subtask belongs to the calling user via its parent task.
const getOwnedSubtask = async (userId: string, subtaskId: string) => {
  const rows = await db
    .select({ subtask: subtasks })
    .from(subtasks)
    .innerJoin(tasks, and(eq(tasks.id, subtasks.taskId), eq(tasks.userId, userId)))
    .where(eq(subtasks.id, subtaskId))
    .limit(1);
  return rows[0]?.subtask;
};

export const addSubtaskAction = async (input: unknown) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const parsed = subtaskCreateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid_input", issues: parsed.error.issues };
  }

  const { taskId, title, order } = parsed.data;

  // Verify the parent task belongs to this user before inserting.
  const parentTask = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)))
    .limit(1)
    .then((rows) => rows[0]);

  if (!parentTask) return { ok: false as const, error: "not_found" };

  const [subtask] = await db
    .insert(subtasks)
    .values({ taskId, title, order })
    .returning();

  return { ok: true as const, data: subtask };
};

export const toggleSubtaskAction = async (subtaskId: string) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const owned = await getOwnedSubtask(session.user.id, subtaskId);
  if (!owned) return { ok: false as const, error: "not_found" };

  const nextStatus = owned.status === "todo" ? "done" : "todo";

  const [updated] = await db
    .update(subtasks)
    .set({ status: nextStatus })
    .where(eq(subtasks.id, subtaskId))
    .returning();

  return { ok: true as const, data: updated };
};

export const deleteSubtaskAction = async (subtaskId: string) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const owned = await getOwnedSubtask(session.user.id, subtaskId);
  if (!owned) return { ok: false as const, error: "not_found" };

  await db.delete(subtasks).where(eq(subtasks.id, subtaskId));
  return { ok: true as const };
};
