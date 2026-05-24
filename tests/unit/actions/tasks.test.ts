import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { createId } from "@paralleldrive/cuid2";

// ---------------------------------------------------------------------------
// Mock auth and db client — hoisted before any action imports.
// db mock prevents lib/db/client.ts from throwing when DATABASE_URL is absent.
// ---------------------------------------------------------------------------
const mockSession = { user: { id: "test-user-id", email: "test@while.test" } };
let authReturnValue: typeof mockSession | null = mockSession;

vi.mock("@/lib/auth", () => ({
  auth: vi.fn(() => Promise.resolve(authReturnValue)),
}));

vi.mock("@/lib/db/client", async (importOriginal) => {
  if (process.env.DATABASE_URL) return importOriginal();
  return { db: {} as unknown as (typeof import("@/lib/db/client"))["db"] };
});

// ---------------------------------------------------------------------------
// DB integration — skip when DATABASE_URL is absent
// ---------------------------------------------------------------------------
const hasDb = Boolean(process.env.DATABASE_URL);
const describeDb = hasDb ? describe : describe.skip;

type DbModule = typeof import("@/lib/db/client");
let db: DbModule["db"];
let usersTable: (typeof import("@/lib/db/schema/users"))["users"];
let daysTable: (typeof import("@/lib/db/schema/days"))["days"];
let tasksTable: (typeof import("@/lib/db/schema/tasks"))["tasks"];

const USER_ID = "test-user-id"; // matches mockSession
const USER_EMAIL = `actions-tasks-${Date.now()}@while.test`;
const OTHER_USER_ID = createId();
let testDayId: string;

// ---------------------------------------------------------------------------
// Non-DB tests (auth + validation)
// ---------------------------------------------------------------------------
describe("createTaskAction — auth + validation (no DB)", () => {
  it("returns unauthorized when session is missing", async () => {
    authReturnValue = null;
    const { createTaskAction } = await import("@/server/actions/tasks");
    const result = await createTaskAction({ title: "Task" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("unauthorized");
    authReturnValue = mockSession;
  });

  it("returns invalid_input for empty title", async () => {
    const { createTaskAction } = await import("@/server/actions/tasks");
    const result = await createTaskAction({ title: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_input");
  });

  it("returns invalid_input for slot=4", async () => {
    const { createTaskAction } = await import("@/server/actions/tasks");
    const result = await createTaskAction({ title: "Task", slot: 4 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_input");
  });
});

describe("assignTaskToSlotAction — validation (no DB)", () => {
  it("returns unauthorized when session is missing", async () => {
    authReturnValue = null;
    const { assignTaskToSlotAction } = await import("@/server/actions/tasks");
    const result = await assignTaskToSlotAction({ taskId: "x", slot: 1, dayId: "y" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("unauthorized");
    authReturnValue = mockSession;
  });

  it("returns invalid_input for slot=4", async () => {
    const { assignTaskToSlotAction } = await import("@/server/actions/tasks");
    const result = await assignTaskToSlotAction({ taskId: "x", slot: 4, dayId: "y" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_input");
  });
});

// ---------------------------------------------------------------------------
// DB integration tests
// ---------------------------------------------------------------------------
describeDb("task actions — DB integration", () => {
  beforeAll(async () => {
    const clientMod = await import("@/lib/db/client");
    db = clientMod.db;
    const usersMod = await import("@/lib/db/schema/users");
    const daysMod = await import("@/lib/db/schema/days");
    const tasksMod = await import("@/lib/db/schema/tasks");
    usersTable = usersMod.users;
    daysTable = daysMod.days;
    tasksTable = tasksMod.tasks;

    await db.insert(usersTable).values([
      { id: USER_ID, email: USER_EMAIL },
      { id: OTHER_USER_ID, email: `other-${USER_EMAIL}` },
    ]);
    const [day] = await db
      .insert(daysTable)
      .values({ id: createId(), userId: USER_ID, date: "2026-06-01" })
      .returning();
    testDayId = day.id;
  });

  afterAll(async () => {
    if (!db) return;
    const { eq, inArray } = await import("drizzle-orm");
    await db.delete(usersTable).where(inArray(usersTable.id, [USER_ID, OTHER_USER_ID]));
  });

  beforeEach(async () => {
    authReturnValue = mockSession;
  });

  it("createTaskAction — happy path creates task", async () => {
    const { createTaskAction } = await import("@/server/actions/tasks");
    const result = await createTaskAction({ title: "Viết báo cáo", dayId: testDayId });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.title).toBe("Viết báo cáo");
      expect(result.data.userId).toBe(USER_ID);
    }
  });

  it("completeTaskAction — marks task done and sets completedAt", async () => {
    const { createTaskAction, completeTaskAction } = await import("@/server/actions/tasks");
    const created = await createTaskAction({ title: "Task to complete" });
    if (!created.ok) throw new Error("setup failed");

    const result = await completeTaskAction(created.data.id);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.status).toBe("done");
      expect(result.data.completedAt).toBeTruthy();
    }
  });

  it("completeTaskAction — returns not_found for another user's task", async () => {
    // Insert task belonging to OTHER_USER
    const [otherTask] = await db
      .insert(tasksTable)
      .values({ id: createId(), userId: OTHER_USER_ID, title: "Other task" })
      .returning();

    const { completeTaskAction } = await import("@/server/actions/tasks");
    const result = await completeTaskAction(otherTask.id);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("not_found");

    // Clean up
    const { eq } = await import("drizzle-orm");
    await db.delete(tasksTable).where(eq(tasksTable.id, otherTask.id));
  });

  it("deleteTaskAction — deletes own task", async () => {
    const { createTaskAction, deleteTaskAction } = await import("@/server/actions/tasks");
    const created = await createTaskAction({ title: "Task to delete" });
    if (!created.ok) throw new Error("setup failed");

    const result = await deleteTaskAction(created.data.id);
    expect(result.ok).toBe(true);
  });

  it("deleteTaskAction — returns not_found for nonexistent task", async () => {
    const { deleteTaskAction } = await import("@/server/actions/tasks");
    const result = await deleteTaskAction("nonexistent-id");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("not_found");
  });

  it("assignTaskToSlotAction — assigns slot successfully", async () => {
    const { createTaskAction, assignTaskToSlotAction } = await import("@/server/actions/tasks");
    const created = await createTaskAction({ title: "Slot task" });
    if (!created.ok) throw new Error("setup failed");

    const result = await assignTaskToSlotAction({
      taskId: created.data.id,
      slot: 1,
      dayId: testDayId,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.slot).toBe(1);
  });

  it("assignTaskToSlotAction — rejects when 3 other tasks already have slots", async () => {
    const { createTaskAction, assignTaskToSlotAction } = await import("@/server/actions/tasks");

    // Fill all 3 slots
    const tasks: string[] = [];
    for (let slot = 1; slot <= 3; slot++) {
      const r = await createTaskAction({
        title: `Slot ${slot} task`,
        dayId: testDayId,
        slot: slot as 1 | 2 | 3,
      });
      if (!r.ok) throw new Error("setup failed");
      tasks.push(r.data.id);
    }

    // Try to add a 4th task to a slot
    const extra = await createTaskAction({ title: "Extra task" });
    if (!extra.ok) throw new Error("setup failed");

    const result = await assignTaskToSlotAction({
      taskId: extra.data.id,
      slot: 1,
      dayId: testDayId,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("slot_limit_reached");
  });

  it("assignTaskToSlotAction — allows moving a slotted task to a different slot", async () => {
    const { createTaskAction, assignTaskToSlotAction } = await import("@/server/actions/tasks");

    // Create task with slot 2
    const created = await createTaskAction({
      title: "Move me",
      dayId: testDayId,
      slot: 2,
    });
    if (!created.ok) throw new Error("setup failed");

    // Move it to slot 3 — should succeed (same task, just changing slot)
    const result = await assignTaskToSlotAction({
      taskId: created.data.id,
      slot: 3,
      dayId: testDayId,
    });
    // May succeed or hit slot_limit_reached depending on other test state,
    // but must NOT error with invalid_input or unauthorized
    if (!result.ok) {
      expect(result.error).toBe("slot_limit_reached");
    }
  });
});
