/**
 * Integration tests for lib/db/queries/*.
 *
 * These tests require a live PostgreSQL database. They are skipped when
 * DATABASE_URL is not set so CI can run them selectively via:
 *   DATABASE_URL=... pnpm test --run tests/unit/db/queries.test.ts
 *
 * Modules are imported dynamically inside each test block so that the
 * module-level guard in lib/db/client.ts (which throws when DATABASE_URL is
 * absent) does not fire during module collection in environments without a DB.
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createId } from "@paralleldrive/cuid2";

const hasDb = Boolean(process.env.DATABASE_URL);
const describeDb = hasDb ? describe : describe.skip;

// ---------------------------------------------------------------------------
// Helpers — typed lazily after dynamic imports resolve
// ---------------------------------------------------------------------------
type DbModule = typeof import("@/lib/db/client");
type DaysQueriesModule = typeof import("@/lib/db/queries/days");
type TasksQueriesModule = typeof import("@/lib/db/queries/tasks");
type SubtasksQueriesModule = typeof import("@/lib/db/queries/subtasks");

let db: DbModule["db"];
let daysQueries: DaysQueriesModule;
let tasksQueries: TasksQueriesModule;
let subtasksQueries: SubtasksQueriesModule;

// Schema tables needed for direct seed/teardown
let usersTable: (typeof import("@/lib/db/schema/users"))["users"];
let daysTable: (typeof import("@/lib/db/schema/days"))["days"];
let tasksTable: (typeof import("@/lib/db/schema/tasks"))["tasks"];
let subtasksTable: (typeof import("@/lib/db/schema/subtasks"))["subtasks"];

// Seed IDs — generated fresh per run to avoid conflicts
const TEST_USER_ID = createId();
const TEST_USER_EMAIL = `queries-test-${Date.now()}@while.test`;
const OTHER_USER_ID = createId();
const OTHER_USER_EMAIL = `queries-test-other-${Date.now()}@while.test`;

// Populated in beforeAll
let testDayId: string;
let testTaskId: string;
let testSubtaskId: string;

// ---------------------------------------------------------------------------
describeDb("DB query integration tests", () => {
  beforeAll(async () => {
    // Dynamic imports prevent module-level throws when DATABASE_URL is absent
    const clientMod = await import("@/lib/db/client");
    db = clientMod.db;

    daysQueries = await import("@/lib/db/queries/days");
    tasksQueries = await import("@/lib/db/queries/tasks");
    subtasksQueries = await import("@/lib/db/queries/subtasks");

    const usersSchemaMod = await import("@/lib/db/schema/users");
    const daysSchemaMod = await import("@/lib/db/schema/days");
    const tasksSchemaMod = await import("@/lib/db/schema/tasks");
    const subtasksSchemaMod = await import("@/lib/db/schema/subtasks");

    usersTable = usersSchemaMod.users;
    daysTable = daysSchemaMod.days;
    tasksTable = tasksSchemaMod.tasks;
    subtasksTable = subtasksSchemaMod.subtasks;

    const { eq } = await import("drizzle-orm");

    // Insert test users
    await db.insert(usersTable).values([
      { id: TEST_USER_ID, email: TEST_USER_EMAIL, timezone: "Asia/Ho_Chi_Minh" },
      { id: OTHER_USER_ID, email: OTHER_USER_EMAIL, timezone: "Asia/Ho_Chi_Minh" },
    ]);

    // Insert a test day for TEST_USER_ID
    const [day] = await db
      .insert(daysTable)
      .values({ id: createId(), userId: TEST_USER_ID, date: "2026-01-15" })
      .returning();
    testDayId = day.id;

    // Insert tasks: slot 2 first, then slot 1, then null-slot backlog task
    const [task2] = await db
      .insert(tasksTable)
      .values({
        id: createId(),
        userId: TEST_USER_ID,
        dayId: testDayId,
        title: "Task slot 2",
        slot: 2,
        status: "todo",
      })
      .returning();

    const [task1] = await db
      .insert(tasksTable)
      .values({
        id: createId(),
        userId: TEST_USER_ID,
        dayId: testDayId,
        title: "Task slot 1",
        slot: 1,
        status: "todo",
      })
      .returning();
    testTaskId = task1.id;

    // A backlog task: no slot
    await db.insert(tasksTable).values({
      id: createId(),
      userId: TEST_USER_ID,
      dayId: testDayId,
      title: "Backlog task",
      slot: null,
      status: "todo",
    });

    // A done task with no slot — should NOT appear in backlog
    await db.insert(tasksTable).values({
      id: createId(),
      userId: TEST_USER_ID,
      dayId: testDayId,
      title: "Done task no slot",
      slot: null,
      status: "done",
    });

    // A task belonging to OTHER_USER_ID in a separate day
    const [otherDay] = await db
      .insert(daysTable)
      .values({ id: createId(), userId: OTHER_USER_ID, date: "2026-01-15" })
      .returning();
    await db.insert(tasksTable).values({
      id: createId(),
      userId: OTHER_USER_ID,
      dayId: otherDay.id,
      title: "Other user task",
      slot: 1,
      status: "todo",
    });

    // Insert a subtask for task1
    const [subtask] = await db
      .insert(subtasksTable)
      .values({
        id: createId(),
        taskId: testTaskId,
        title: "Subtask 1",
        order: 0,
        status: "todo",
      })
      .returning();
    testSubtaskId = subtask.id;

    // Suppress unused-variable lint for task2 — it's used for ordering tests
    void task2;
  });

  afterAll(async () => {
    if (!db) return;
    const { eq, or } = await import("drizzle-orm");
    // Cascade on users will clean up days, tasks, subtasks
    await db
      .delete(usersTable)
      .where(or(eq(usersTable.id, TEST_USER_ID), eq(usersTable.id, OTHER_USER_ID)));
  });

  // -------------------------------------------------------------------------
  // getDay
  // -------------------------------------------------------------------------
  it("getDay returns undefined when day does not exist", async () => {
    const result = await daysQueries.getDay(TEST_USER_ID, "1999-01-01");
    expect(result).toBeUndefined();
  });

  it("getDay returns the correct day when it exists", async () => {
    const result = await daysQueries.getDay(TEST_USER_ID, "2026-01-15");
    expect(result).toBeDefined();
    expect(result?.userId).toBe(TEST_USER_ID);
    expect(result?.date).toBe("2026-01-15");
  });

  // -------------------------------------------------------------------------
  // getOrCreateToday
  // -------------------------------------------------------------------------
  it("getOrCreateToday creates a new day when none exists", async () => {
    const newDate = "2026-03-01";
    const day = await daysQueries.getOrCreateToday(TEST_USER_ID, newDate);
    expect(day).toBeDefined();
    expect(day.userId).toBe(TEST_USER_ID);
    expect(day.date).toBe(newDate);
  });

  it("getOrCreateToday is idempotent — returns same day on second call", async () => {
    const date = "2026-04-01";
    const first = await daysQueries.getOrCreateToday(TEST_USER_ID, date);
    const second = await daysQueries.getOrCreateToday(TEST_USER_ID, date);
    expect(first.id).toBe(second.id);
  });

  // -------------------------------------------------------------------------
  // getDayWithTasks
  // -------------------------------------------------------------------------
  it("getDayWithTasks returns day with nested tasks and subtasks", async () => {
    const result = await daysQueries.getDayWithTasks(TEST_USER_ID, "2026-01-15");
    expect(result).toBeDefined();
    expect(result?.userId).toBe(TEST_USER_ID);

    // Should have tasks (slot 1, slot 2, null-slot, done no-slot)
    expect(result?.tasks.length).toBeGreaterThanOrEqual(2);

    // task1 (slot 1) should have the subtask nested inside
    const task1 = result?.tasks.find((t) => t.id === testTaskId);
    expect(task1).toBeDefined();
    expect(task1?.subtasks.length).toBe(1);
    expect(task1?.subtasks[0].id).toBe(testSubtaskId);
  });

  it("getDayWithTasks orders tasks by slot asc nulls last", async () => {
    const result = await daysQueries.getDayWithTasks(TEST_USER_ID, "2026-01-15");
    const slottedTasks = result?.tasks.filter((t) => t.slot !== null) ?? [];
    const slots = slottedTasks.map((t) => t.slot);

    // Slots must be in ascending order
    for (let i = 1; i < slots.length; i++) {
      expect(slots[i]!).toBeGreaterThanOrEqual(slots[i - 1]!);
    }

    // Null-slot tasks should appear last
    const hasNullAtEnd =
      result?.tasks.at(-1)?.slot === null ||
      result?.tasks.filter((t) => t.slot === null).every((t) => {
        const idx = result!.tasks.indexOf(t);
        return result!.tasks.slice(0, idx).every((s) => s.slot !== null);
      });
    expect(hasNullAtEnd).toBe(true);
  });

  it("getDayWithTasks only returns tasks belonging to the querying user", async () => {
    const result = await daysQueries.getDayWithTasks(TEST_USER_ID, "2026-01-15");
    const allUserIds = result?.tasks.map((t) => t.userId) ?? [];
    expect(allUserIds.every((uid) => uid === TEST_USER_ID)).toBe(true);
  });

  // -------------------------------------------------------------------------
  // getTodayTasks
  // -------------------------------------------------------------------------
  it("getTodayTasks returns tasks ordered by slot asc (nulls last)", async () => {
    const result = await tasksQueries.getTodayTasks(TEST_USER_ID, testDayId);
    expect(result.length).toBeGreaterThanOrEqual(2);

    const slotted = result.filter((t) => t.slot !== null);
    for (let i = 1; i < slotted.length; i++) {
      expect(slotted[i].slot!).toBeGreaterThanOrEqual(slotted[i - 1].slot!);
    }

    // All null-slot tasks must be after all slotted tasks
    const firstNull = result.findIndex((t) => t.slot === null);
    if (firstNull !== -1) {
      expect(result.slice(firstNull).every((t) => t.slot === null)).toBe(true);
    }
  });

  it("getTodayTasks does NOT return tasks from a different user", async () => {
    // Query with TEST_USER_ID but pass OTHER_USER's dayId — must return empty
    // because the prepared statement filters userId AND dayId together.
    // First get the other user's day id
    const { eq, and } = await import("drizzle-orm");
    const otherDays = await db
      .select()
      .from(daysTable)
      .where(eq(daysTable.userId, OTHER_USER_ID));
    const otherDayId = otherDays[0]?.id;

    // Querying with TEST_USER_ID against OTHER_USER's dayId must return nothing
    const result = await tasksQueries.getTodayTasks(TEST_USER_ID, otherDayId ?? "nonexistent");
    expect(result).toHaveLength(0);
  });

  // -------------------------------------------------------------------------
  // getTask
  // -------------------------------------------------------------------------
  it("getTask returns the task when userId matches", async () => {
    const task = await tasksQueries.getTask(TEST_USER_ID, testTaskId);
    expect(task).toBeDefined();
    expect(task?.id).toBe(testTaskId);
  });

  it("getTask returns undefined for wrong userId (security)", async () => {
    const task = await tasksQueries.getTask(OTHER_USER_ID, testTaskId);
    expect(task).toBeUndefined();
  });

  // -------------------------------------------------------------------------
  // getBacklog
  // -------------------------------------------------------------------------
  it("getBacklog returns only todo tasks with no slot", async () => {
    const backlog = await tasksQueries.getBacklog(TEST_USER_ID);
    expect(backlog.length).toBeGreaterThanOrEqual(1);
    // Every result must be todo and have no slot
    expect(backlog.every((t) => t.status === "todo" && t.slot === null)).toBe(true);
    // Done tasks with no slot must not appear
    expect(backlog.find((t) => t.title === "Done task no slot")).toBeUndefined();
  });

  it("getBacklog does not return tasks from other users", async () => {
    const backlog = await tasksQueries.getBacklog(TEST_USER_ID);
    expect(backlog.every((t) => t.userId === TEST_USER_ID)).toBe(true);
  });

  // -------------------------------------------------------------------------
  // getSubtasks
  // -------------------------------------------------------------------------
  it("getSubtasks returns subtasks for a task owned by userId", async () => {
    const result = await subtasksQueries.getSubtasks(TEST_USER_ID, testTaskId);
    expect(result.length).toBe(1);
    expect(result[0].id).toBe(testSubtaskId);
    expect(result[0].taskId).toBe(testTaskId);
  });

  it("getSubtasks returns empty array when userId does not own the task", async () => {
    // OTHER_USER tries to fetch subtasks of TEST_USER's task — must be empty
    const result = await subtasksQueries.getSubtasks(OTHER_USER_ID, testTaskId);
    expect(result).toHaveLength(0);
  });
});
