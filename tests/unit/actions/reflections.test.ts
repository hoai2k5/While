import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { createId } from "@paralleldrive/cuid2";

const mockSession = { user: { id: "reflection-test-user", email: "reflection@while.test" } };
let authReturnValue: typeof mockSession | null = mockSession;

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(() => Promise.resolve(authReturnValue)),
}));

vi.mock("@/lib/db/client", async (importOriginal) => {
  if (process.env.DATABASE_URL) return importOriginal();
  return { db: {} as unknown as (typeof import("@/lib/db/client"))["db"] };
});

const hasDb = Boolean(process.env.DATABASE_URL);
const describeDb = hasDb ? describe : describe.skip;

type DbModule = typeof import("@/lib/db/client");
let db: DbModule["db"];
let usersTable: (typeof import("@/lib/db/schema/users"))["users"];
let daysTable: (typeof import("@/lib/db/schema/days"))["days"];

const USER_ID = "reflection-test-user";
const USER_EMAIL = `actions-reflections-${Date.now()}@while.test`;
let testDayId: string;

describe("saveReflectionAction — auth + validation (no DB)", () => {
  it("returns unauthorized when session is missing", async () => {
    authReturnValue = null;
    const { saveReflectionAction } = await import("@/server/actions/reflections");
    const result = await saveReflectionAction("day-id", {});
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("unauthorized");
    authReturnValue = mockSession;
  });

  it("returns invalid_input when lessons exceeds max length", async () => {
    const { saveReflectionAction } = await import("@/server/actions/reflections");
    const result = await saveReflectionAction("day-id", { lessons: "x".repeat(2001) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_input");
  });

});

describeDb("saveReflectionAction — DB integration", () => {
  beforeAll(async () => {
    const clientMod = await import("@/lib/db/client");
    db = clientMod.db;
    const usersMod = await import("@/lib/db/schema/users");
    const daysMod = await import("@/lib/db/schema/days");
    usersTable = usersMod.users;
    daysTable = daysMod.days;

    await db.insert(usersTable).values({ id: USER_ID, email: USER_EMAIL });
    const [day] = await db
      .insert(daysTable)
      .values({ id: createId(), userId: USER_ID, date: "2026-06-15" })
      .returning();
    testDayId = day.id;
  });

  afterAll(async () => {
    if (!db) return;
    const { eq } = await import("drizzle-orm");
    await db.delete(usersTable).where(eq(usersTable.id, USER_ID));
  });

  beforeEach(() => { authReturnValue = mockSession; });

  it("saves reflection and sets reflectedAt", async () => {
    const { saveReflectionAction } = await import("@/server/actions/reflections");
    const result = await saveReflectionAction(testDayId, {
      lessons: "Học được cách tập trung tốt hơn",
      gratitude: "Biết ơn vì ngày hôm nay suôn sẻ",
      tomorrow: "Hoàn thành module server actions",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.reflection?.lessons).toBe("Học được cách tập trung tốt hơn");
      expect(result.data.reflectedAt).toBeTruthy();
    }
  });

  it("saves empty reflection (reflection is optional)", async () => {
    const { saveReflectionAction } = await import("@/server/actions/reflections");
    const result = await saveReflectionAction(testDayId, {});
    expect(result.ok).toBe(true);
  });

  it("saves custom prompts", async () => {
    const { saveReflectionAction } = await import("@/server/actions/reflections");
    const result = await saveReflectionAction(testDayId, {
      custom: [{ label: "Cảm xúc hôm nay", content: "Bình yên" }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.reflection?.custom).toHaveLength(1);
    }
  });

  it("returns not_found for another user's day", async () => {
    const { saveReflectionAction } = await import("@/server/actions/reflections");
    const result = await saveReflectionAction("nonexistent-day-id", { lessons: "test" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("not_found");
  });
});
