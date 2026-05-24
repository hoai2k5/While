import { TaskCardSkeleton } from "@/components/task/task-card-skeleton";

export default function TodayLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <div className="h-10 bg-surface-2 rounded w-52 animate-pulse" />
        <div className="h-4 bg-surface-2 rounded w-36 mt-1 animate-pulse" />
      </div>
      <div className="space-y-4">
        <TaskCardSkeleton />
        <TaskCardSkeleton />
        <TaskCardSkeleton />
      </div>
    </div>
  );
}
