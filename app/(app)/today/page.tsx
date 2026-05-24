import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema/users";
import { eq } from "drizzle-orm";
import { getTodayInTimezone, getHourInTimezone, getTodayDate, dateToDateString } from "@/lib/time";
import { getOrCreateToday, getDayWithTasks, getDay, getRecentDayStatuses } from "@/lib/db/queries/days";
import { getBacklog, getTodayTasks, getTagSuggestions } from "@/lib/db/queries/tasks";
import { TodayLayout } from "@/components/today/today-layout";

export default async function TodayPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const userId = session.user.id;

  const user = await db
    .select({ timezone: users.timezone })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
    .then((rows) => rows[0]);

  const timezone = user?.timezone ?? "Asia/Ho_Chi_Minh";
  const todayStr = getTodayInTimezone(timezone);
  const currentHour = getHourInTimezone(timezone);

  const todayDate = getTodayDate(timezone);
  const tomorrowStr = dateToDateString(new Date(todayDate.getTime() + 24 * 60 * 60 * 1000));

  const [day, dayWithTasks, backlogTasks, tomorrowDay, tagSuggestions, recentDayStatuses] =
    await Promise.all([
      getOrCreateToday(userId, todayStr),
      getDayWithTasks(userId, todayStr),
      getBacklog(userId),
      getDay(userId, tomorrowStr),
      getTagSuggestions(userId),
      getRecentDayStatuses(userId, 30),
    ]);

  const tomorrowTasks = tomorrowDay
    ? (await getTodayTasks(userId, tomorrowDay.id)).map((t) => ({ id: t.id, title: t.title }))
    : [];

  const todayTasks = dayWithTasks?.tasks ?? [];

  const unfinishedTasks = todayTasks
    .filter((t) => t.priority === "high" && t.status === "todo")
    .map((t) => ({ id: t.id, title: t.title }));

  return (
    <TodayLayout
      dayId={day.id}
      todayStr={todayStr}
      timezone={timezone}
      currentHour={currentHour}
      todayTasks={todayTasks}
      backlogTasks={backlogTasks}
      dayReflection={day.reflection ?? null}
      alreadyReflected={!!day.reflectedAt}
      unfinishedTasks={unfinishedTasks}
      tomorrowTasks={tomorrowTasks}
      tagSuggestions={tagSuggestions}
      recentDayStatuses={recentDayStatuses}
    />
  );
}
