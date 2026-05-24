import { createId } from "@paralleldrive/cuid2";
import {
  date,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export type ReflectionContent = {
  lessons: string | string[];
  gratitude: string;
  tomorrow: string;
  custom: { label: string; content: string }[];
};

export const days = pgTable(
  "days",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    reflection: jsonb("reflection").$type<ReflectionContent>(),
    reflectedAt: timestamp("reflected_at", { mode: "date", withTimezone: true }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("days_user_id_date_uidx").on(t.userId, t.date),
    index("days_user_id_idx").on(t.userId),
  ]
);

export type Day = typeof days.$inferSelect;
export type NewDay = typeof days.$inferInsert;
