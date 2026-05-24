"use client";

import { useState, useTransition } from "react";
import { carryOverTaskAction } from "@/server/actions/tasks";

type UnfinishedTask = { id: string; title: string };
type Decision = "carry" | "backlog" | "drop";

const DECISION_LABELS: Record<Decision, string> = {
  carry: "Kéo sang mai",
  backlog: "Về backlog",
  drop: "Bỏ",
};

type CarryOverModalProps = {
  tasks: UnfinishedTask[];
  onDone: () => void;
};

export const CarryOverModal = ({ tasks, onDone }: CarryOverModalProps) => {
  const [decisions, setDecisions] = useState<Record<string, Decision | null>>(
    Object.fromEntries(tasks.map((t) => [t.id, null]))
  );
  const [isPending, startTransition] = useTransition();

  const setDecision = (taskId: string, decision: Decision) => {
    setDecisions((prev) => ({
      ...prev,
      [taskId]: prev[taskId] === decision ? null : decision,
    }));
  };

  const carryAll = () => {
    setDecisions(Object.fromEntries(tasks.map((t) => [t.id, "carry"])));
  };

  const handleConfirm = () => {
    startTransition(async () => {
      await Promise.all(
        Object.entries(decisions)
          .filter(([, d]) => d !== null)
          .map(([taskId, decision]) => carryOverTaskAction(taskId, decision!))
      );
      onDone();
    });
  };

  return (
    <div className="glass-card p-6 space-y-5">
      <div className="space-y-1">
        <h3 className="font-heading text-xl text-foreground">
          Một vài việc chưa xong...
        </h3>
        <p className="text-sm text-muted">Bạn muốn làm gì với chúng?</p>
      </div>

      {/* Quick action */}
      <button
        type="button"
        onClick={carryAll}
        className="text-sm text-muted hover:text-foreground underline underline-offset-2 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent rounded"
      >
        Kéo tất cả sang mai
      </button>

      <div className="space-y-4">
        {tasks.map((task) => {
          const d = decisions[task.id];
          return (
            <div key={task.id} className="space-y-2">
              <p className="text-sm text-foreground leading-snug">{task.title}</p>
              <div className="flex gap-2 flex-wrap">
                {(["carry", "backlog", "drop"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setDecision(task.id, option)}
                    className={`px-3 py-1.5 rounded-lg text-sm border transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent min-h-[36px] ${
                      d === option
                        ? "bg-accent text-white border-accent"
                        : "bg-surface text-muted border-border hover:border-accent hover:text-foreground"
                    }`}
                  >
                    {DECISION_LABELS[option]}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleConfirm}
        disabled={isPending}
        className="w-full py-3 rounded-xl bg-surface text-foreground font-heading text-base border border-border hover:border-accent transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent"
      >
        {isPending ? "Đang xử lý..." : "Hoàn tất"}
      </button>
    </div>
  );
};
