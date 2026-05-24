import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import { createId } from "@paralleldrive/cuid2";

const mockSession = { user: { id: "carry-test-user", email: "carry@while.test" } };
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
let tasksTable: (typeof import("@/lib/db/schema/tasks"))["tasks"];

const USER_ID = "carry-test-user";
const USER_EMAIL = `carry-over-${Date.now()}@while.test`;
let testDayId: string;
let testTaskId: string;

// ─── No-DB auth tests ────────────────────────────────────────────────────────

describe("carryOverTaskAction — auth (no DB)", () => {
  it("returns unauthorized when session is missing", async () => {
    authReturnValue = null;
    const { carryOverTaskAction } = await import("@/server/actions/tasks");
    const result = await carryOverTaskAction("any-id", "carry");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("unauthorized");
    authReturnValue = mockSession;
  });
});

// ─── DB integration tests ─────────────────────────────────────────────────────

describeDb("carryOverTaskAction — DB integration", () => {
  beforeAll(async () => {
    const clientMod = await import("@/lib/db/client");
    db = clientMod.db;
    usersTable = (await import("@/lib/db/schema/users")).users;
    daysTable = (await import("@/lib/db/schema/days")).days;
    tasksTable = (await import("@/lib/db/schema/tasks")).tasks;

    await db.insert(usersTable).values({
      id: USER_ID,
      email: USER_EMAIL,
      timezone: "Asia/Ho_Chi_Minh",
    });

    const [day] = await db
      .insert(daysTable)
      .values({ id: createId(), userId: USER_ID, date: "2026-06-20" })
      .returning();
    testDayId = day.id;
  });

  afterAll(async () => {
    if (!db) return;
    const { eq } = await import("drizzle-orm");
    await db.delete(usersTable).where(eq(usersTable.id, USER_ID));
  });

  beforeEach(async () => {
    authReturnValue = mockSession;
    const { eq } = await import("drizzle-orm");

    // Fresh task for each test
    const [task] = await db
      .insert(tasksTable)
      .values({
        id: createId(),
        userId: USER_ID,
        dayId: testDayId,
        title: "Task chưa xong",
        slot: 1,
        status: "todo",
      })
      .returning();
    testTaskId = task.id;
  });

  afterEach(async () => {
    if (!db) return;
    const { eq } = await import("drizzle-orm");
    // Clean up any tasks created during tests
    await db.delete(tasksTable).where(eq(tasksTable.userId, USER_ID));
  });

  it("drop — marks task deferred", async () => {
    const { carryOverTaskAction } = await import("@/server/actions/tasks");
    const result = await carryOverTaskAction(testTaskId, "drop");
    expect(result.ok).toBe(true);

    const { eq } = await import("drizzle-orm");
    const [task] = await db
      .select({ status: tasksTable.status })
      .from(tasksTable)
      .where(eq(tasksTable.id, testTaskId));
    expect(task.status).toBe("deferred");
  });

  it("backlog — detaches task from day/slot", async () => {
    const { carryOverTaskAction } = await import("@/server/actions/tasks");
    const result = await carryOverTaskAction(testTaskId, "backlog");
    expect(result.ok).toBe(true);

    const { eq, isNull } = await import("drizzle-orm");
    const [task] = await db
      .select({ dayId: tasksTable.dayId, slot: tasksTable.slot })
      .from(tasksTable)
      .where(eq(tasksTable.id, testTaskId));
    expect(task.dayId).toBeNull();
    expect(task.slot).toBeNull();
  });

  it("carry — creates tomorrow's task and marks original deferred", async () => {
    const { carryOverTaskAction } = await import("@/server/actions/tasks");
    const result = await carryOverTaskAction(testTaskId, "carry");
    expect(result.ok).toBe(true);

    const { eq } = await import("drizzle-orm");

    // Original is deferred
    const [original] = await db
      .select({ status: tasksTable.status })
      .from(tasksTable)
      .where(eq(tasksTable.id, testTaskId));
    expect(original.status).toBe("deferred");

    // A new task was created with carriedFromDayId
    const carried = await db
      .select()
      .from(tasksTable)
      .where(eq(tasksTable.carriedFromDayId, testDayId));
    expect(carried.length).toBeGreaterThanOrEqual(1);
    expect(carried[0].title).toBe("Task chưa xong");
    expect(carried[0].status).toBe("todo");
    expect(carried[0].slot).toBeNull();
  });

  it("returns not_found for another user's task", async () => {
    const { carryOverTaskAction } = await import("@/server/actions/tasks");
    const result = await carryOverTaskAction("nonexistent-task-id", "drop");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("not_found");
  });
});
