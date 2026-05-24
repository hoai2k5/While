import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";
import { db } from "@/lib/db/client";
import { days } from "@/lib/db/schema/days";
import { tasks } from "@/lib/db/schema/tasks";
import type { Day } from "@/lib/db/schema/days";

// ---------------------------------------------------------------------------
// Prepared statement — hot path, called on every today-page load
// ---------------------------------------------------------------------------
const getDayPrepared = db
  .select()
  .from(days)
  .where(
    and(
      eq(days.userId, sql.placeholder("userId")),
      eq(days.date, sql.placeholder("date"))
    )
  )
  .limit(1)
  .prepare("get_day");

export const getDay = async (
  userId: string,
  date: string // "YYYY-MM-DD"
): Promise<Day | undefined> => {
  const rows = await getDayPrepared.execute({ userId, date });
  return rows[0];
};

// ---------------------------------------------------------------------------
// getOrCreateToday
// ---------------------------------------------------------------------------
export const getOrCreateToday = async (
  userId: string,
  date: string // "YYYY-MM-DD" — must come from getTodayInTimezone(user.timezone)
): Promise<Day> => {
  const existing = await getDay(userId, date);
  if (existing) return existing;

  // onConflictDoNothing handles the race condition when two requests arrive
  // simultaneously for the same (userId, date).
  const [inserted] = await db
    .insert(days)
    .values({ id: createId(), userId, date })
    .onConflictDoNothing()
    .returning();

  if (!inserted) {
    // Another request won the race — fetch the row it created.
    const row = await getDay(userId, date);
    if (!row) throw new Error(`Failed to get or create day for ${userId} on ${date}`);
    return row;
  }

  return inserted;
};

// ---------------------------------------------------------------------------
// getDayWithTasks — returns the day with its tasks and each task's subtasks,
// ordered by slot asc (nulls last), then createdAt asc.
// ---------------------------------------------------------------------------
export const getDayWithTasks = async (userId: string, date: string) => {
  return db.query.days.findFirst({
    where: and(eq(days.userId, userId), eq(days.date, date)),
    with: {
      tasks: {
        // Extra userId guard inside the relation ensures no cross-user leak
        // even if dayId were somehow shared (defence-in-depth).
        where: eq(tasks.userId, userId),
        // 'high' < 'normal' alphabetically → high-priority tasks naturally sort first
        orderBy: [asc(tasks.priority), asc(tasks.createdAt)],
        with: {
          subtasks: {
            orderBy: (s, { asc: a }) => [a(s.order)],
          },
        },
      },
    },
  });
};

// ---------------------------------------------------------------------------
// getRecentDayStatuses
// Returns the last `n` day records for the user with:
//   - date string ("YYYY-MM-DD")
//   - whether the day was reflected (reflectedAt !== null)
//   - count of high-priority done tasks
// Used by CalendarWidget to render the focus-streak dots.
// ---------------------------------------------------------------------------
export const getRecentDayStatuses = async (userId: string, n = 30) => {
  const rows = await db
    .select({
      date: days.date,
      reflectedAt: days.reflectedAt,
      highDone: count(tasks.id),
    })
    .from(days)
    .leftJoin(
      tasks,
      and(
        eq(tasks.dayId, days.id),
        eq(tasks.userId, userId),
        eq(tasks.priority, "high"),
        eq(tasks.status, "done")
      )
    )
    .where(eq(days.userId, userId))
    .groupBy(days.date, days.reflectedAt)
    .orderBy(desc(days.date))
    .limit(n);

  // Serialize for RSC → Client Component boundary
  return rows.map((r) => ({
    date: r.date as string,
    reflected: r.reflectedAt !== null,
    highDone: r.highDone,
  }));
};
