import { relations } from "drizzle-orm";
import { users } from "./users";
import { days } from "./days";
import { tasks } from "./tasks";
import { subtasks } from "./subtasks";

export const usersRelations = relations(users, ({ many }) => ({
  days: many(days),
  tasks: many(tasks),
}));

export const daysRelations = relations(days, ({ one, many }) => ({
  user: one(users, { fields: [days.userId], references: [users.id] }),
  tasks: many(tasks, { relationName: "dayTasks" }),
  carriedTasks: many(tasks, { relationName: "carriedFromDay" }),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
  day: one(days, {
    fields: [tasks.dayId],
    references: [days.id],
    relationName: "dayTasks",
  }),
  carriedFromDay: one(days, {
    fields: [tasks.carriedFromDayId],
    references: [days.id],
    relationName: "carriedFromDay",
  }),
  subtasks: many(subtasks),
}));

export const subtasksRelations = relations(subtasks, ({ one }) => ({
  task: one(tasks, { fields: [subtasks.taskId], references: [tasks.id] }),
}));
