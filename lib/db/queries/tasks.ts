import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks } from "@/lib/db/schema/tasks";
import type { Task } from "@/lib/db/schema/tasks";

// ---------------------------------------------------------------------------
// Prepared statement — called on every today-page load
// sortOrder is authoritative for drag-and-drop order; priority is NOT a sort key.
// ---------------------------------------------------------------------------
const getTodayTasksPrepared = db
  .select()
  .from(tasks)
  .where(
    and(
      eq(tasks.userId, sql.placeholder("userId")),
      eq(tasks.dayId, sql.placeholder("dayId"))
    )
  )
  .orderBy(asc(tasks.sortOrder), asc(tasks.createdAt))
  .prepare("get_today_tasks_v3");

export const getTodayTasks = async (
  userId: string,
  dayId: string
): Promise<Task[]> => {
  return getTodayTasksPrepared.execute({ userId, dayId });
};

// ---------------------------------------------------------------------------
// getTagSuggestions — all distinct tags ever used by this user (for autocomplete)
// ---------------------------------------------------------------------------
export const getTagSuggestions = async (userId: string): Promise<string[]> => {
  const rows = await db.execute(
    sql`SELECT DISTINCT unnest(${tasks.tags}) AS tag
        FROM ${tasks}
        WHERE ${tasks.userId} = ${userId}
        ORDER BY tag`
  );
  return (rows as unknown as { tag: string }[]).map((r) => r.tag);
};

// ---------------------------------------------------------------------------
// getTask
// ---------------------------------------------------------------------------
export const getTask = async (
  userId: string,
  taskId: string
): Promise<Task | undefined> => {
  const rows = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.id, taskId)))
    .limit(1);
  return rows[0];
};

// ---------------------------------------------------------------------------
// getBacklog — unscheduled todo tasks (no day assigned)
// ---------------------------------------------------------------------------
export const getBacklog = async (userId: string): Promise<Task[]> => {
  return db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        eq(tasks.status, "todo"),
        isNull(tasks.dayId)
      )
    )
    .orderBy(asc(tasks.createdAt));
};
