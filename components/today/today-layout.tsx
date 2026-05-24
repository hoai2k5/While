"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Task } from "@/lib/db/schema/tasks";
import type { Subtask } from "@/lib/db/schema/subtasks";
import type { ReflectionContent } from "@/lib/db/schema/days";
import { CalendarWidget } from "./calendar-widget";
import { TaskPanel } from "./task-panel";
import { ReflectionPanel } from "./reflection-panel";
import { ReflectionDrawer } from "@/components/reflection/reflection-drawer";

type TodayTask = Task & { subtasks: Subtask[] };

type DayStatus = { date: string; reflected: boolean; highDone: number };

type TodayLayoutProps = {
  dayId: string;
  todayStr: string;
  timezone: string;
  currentHour: number;
  todayTasks: TodayTask[];
  backlogTasks: Task[];
  dayReflection: ReflectionContent | null;
  alreadyReflected: boolean;
  unfinishedTasks: { id: string; title: string }[];
  tomorrowTasks: { id: string; title: string }[];
  tagSuggestions: string[];
  recentDayStatuses: DayStatus[];
};

export const TodayLayout = ({
  dayId,
  todayStr,
  timezone,
  todayTasks,
  backlogTasks,
  dayReflection,
  alreadyReflected,
  unfinishedTasks,
  tomorrowTasks,
  tagSuggestions,
  recentDayStatuses,
}: TodayLayoutProps) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const router = useRouter();

  const hasReflectionContent =
    dayReflection !== null &&
    (
      (Array.isArray(dayReflection.lessons)
        ? dayReflection.lessons.some((l) => l.trim())
        : !!dayReflection.lessons) ||
      !!dayReflection.gratitude ||
      !!dayReflection.tomorrow
    );

  return (
    <>
      {/* Top-right: date + mini calendar + streak */}
      <CalendarWidget recentDayStatuses={recentDayStatuses} />

      {/* Bottom-left: today's tasks */}
      <TaskPanel
        dayId={dayId}
        todayStr={todayStr}
        timezone={timezone}
        todayTasks={todayTasks}
        backlogTasks={backlogTasks}
        tagSuggestions={tagSuggestions}
      />

      {/* Bottom-right: reflection */}
      <ReflectionPanel
        dayId={dayId}
        dayReflection={dayReflection}
        onEndDay={() => setDrawerOpen(true)}
      />

      {/* Full-screen reflection drawer for end-of-day flow */}
      <ReflectionDrawer
        isOpen={drawerOpen}
        onOpen={() => setDrawerOpen(true)}
        onClose={() => {
          setDrawerOpen(false);
          router.refresh();
        }}
        dayId={dayId}
        dayReflection={dayReflection}
        alreadyReflected={alreadyReflected}
        unfinishedTasks={unfinishedTasks}
        hasContent={hasReflectionContent}
        tomorrowTasks={tomorrowTasks}
      />
    </>
  );
};
