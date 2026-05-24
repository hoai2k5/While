import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { subtasks } from "@/lib/db/schema/subtasks";
import { tasks } from "@/lib/db/schema/tasks";
import type { Subtask } from "@/lib/db/schema/subtasks";

// ---------------------------------------------------------------------------
// getSubtasks
// Subtasks have no userId column — ownership is enforced by joining through
// tasks and filtering tasks.userId. This prevents fetching subtasks for a
// task that belongs to a different user.
// ---------------------------------------------------------------------------
export const getSubtasks = async (
  userId: string,
  taskId: string
): Promise<Subtask[]> => {
  const rows = await db
    .select({ subtask: subtasks })
    .from(subtasks)
    .innerJoin(
      tasks,
      and(eq(tasks.id, subtasks.taskId), eq(tasks.userId, userId))
    )
    .where(eq(subtasks.taskId, taskId))
    .orderBy(asc(subtasks.order));

  return rows.map((r) => r.subtask);
};
