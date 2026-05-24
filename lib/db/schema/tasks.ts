import { createId } from "@paralleldrive/cuid2";
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { days } from "./days";
import { users } from "./users";

export const taskStatusEnum = pgEnum("task_status", ["todo", "done", "deferred"]);
export const taskPriorityEnum = pgEnum("task_priority", ["high", "normal"]);

export const tasks = pgTable(
  "tasks",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dayId: text("day_id").references(() => days.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    slot: integer("slot"),
    timeBlockStart: timestamp("time_block_start", {
      mode: "date",
      withTimezone: true,
    }),
    timeBlockEnd: timestamp("time_block_end", {
      mode: "date",
      withTimezone: true,
    }),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    status: taskStatusEnum("status").notNull().default("todo"),
    priority: taskPriorityEnum("priority").notNull().default("normal"),
    sortOrder: integer("sort_order"),
    completedAt: timestamp("completed_at", { mode: "date", withTimezone: true }),
    carriedFromDayId: text("carried_from_day_id").references(() => days.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    check("tasks_slot_check", sql`${t.slot} is null or ${t.slot} in (1, 2, 3)`),
    index("tasks_user_id_day_id_idx").on(t.userId, t.dayId),
    index("tasks_user_id_status_idx").on(t.userId, t.status),
  ]
);

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
