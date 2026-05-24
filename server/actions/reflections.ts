"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { days } from "@/lib/db/schema/days";
import { auth } from "@/lib/auth";
import { reflectionSchema } from "@/lib/validation/days";

export const saveReflectionAction = async (dayId: string, input: unknown) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const parsed = reflectionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid_input", issues: parsed.error.issues };
  }

  const [day] = await db
    .update(days)
    .set({ reflection: parsed.data, reflectedAt: new Date() })
    .where(and(eq(days.id, dayId), eq(days.userId, session.user.id)))
    .returning();

  if (!day) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: day };
};

// Saves reflection content without marking the day as reflected.
// Used for auto-save (e.g., lessons on blur) so the completion flow isn't triggered prematurely.
export const saveReflectionDraftAction = async (dayId: string, input: unknown) => {
  const session = await auth();
  if (!session?.user?.id) return { ok: false as const, error: "unauthorized" };

  const parsed = reflectionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid_input", issues: parsed.error.issues };
  }

  const [day] = await db
    .update(days)
    .set({ reflection: parsed.data })
    .where(and(eq(days.id, dayId), eq(days.userId, session.user.id)))
    .returning();

  if (!day) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: day };
};
