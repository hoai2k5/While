import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { createId } from "@paralleldrive/cuid2";

const mockSession = { user: { id: "subtask-test-user", email: "subtask@while.test" } };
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
let tasksTable: (typeof import("@/lib/db/schema/tasks"))["tasks"];

const USER_ID = "subtask-test-user";
const USER_EMAIL = `actions-subtasks-${Date.now()}@while.test`;
let testTaskId: string;

describe("addSubtaskAction — auth + validation (no DB)", () => {
  it("returns unauthorized when session is missing", async () => {
    authReturnValue = null;
    const { addSubtaskAction } = await import("@/server/actions/subtasks");
    const result = await addSubtaskAction({ taskId: "x", title: "Sub" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("unauthorized");
    authReturnValue = mockSession;
  });

  it("returns invalid_input for empty title", async () => {
    const { addSubtaskAction } = await import("@/server/actions/subtasks");
    const result = await addSubtaskAction({ taskId: "x", title: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("invalid_input");
  });
});

describeDb("subtask actions — DB integration", () => {
  beforeAll(async () => {
    const clientMod = await import("@/lib/db/client");
    db = clientMod.db;
    const usersMod = await import("@/lib/db/schema/users");
    const tasksMod = await import("@/lib/db/schema/tasks");
    usersTable = usersMod.users;
    tasksTable = tasksMod.tasks;

    await db.insert(usersTable).values({ id: USER_ID, email: USER_EMAIL });
    const [task] = await db
      .insert(tasksTable)
      .values({ id: createId(), userId: USER_ID, title: "Parent task" })
      .returning();
    testTaskId = task.id;
  });

  afterAll(async () => {
    if (!db) return;
    const { eq } = await import("drizzle-orm");
    await db.delete(usersTable).where(eq(usersTable.id, USER_ID));
  });

  beforeEach(() => { authReturnValue = mockSession; });

  it("addSubtaskAction — creates subtask on owned task", async () => {
    const { addSubtaskAction } = await import("@/server/actions/subtasks");
    const result = await addSubtaskAction({ taskId: testTaskId, title: "Việc nhỏ 1" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.title).toBe("Việc nhỏ 1");
      expect(result.data.status).toBe("todo");
    }
  });

  it("addSubtaskAction — returns not_found for unowned task", async () => {
    const { addSubtaskAction } = await import("@/server/actions/subtasks");
    const result = await addSubtaskAction({ taskId: "nonexistent", title: "Sub" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("not_found");
  });

  it("toggleSubtaskAction — toggles todo → done", async () => {
    const { addSubtaskAction, toggleSubtaskAction } = await import("@/server/actions/subtasks");
    const added = await addSubtaskAction({ taskId: testTaskId, title: "Toggle me" });
    if (!added.ok) throw new Error("setup failed");

    const result = await toggleSubtaskAction(added.data.id);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.status).toBe("done");
  });

  it("toggleSubtaskAction — toggles done → todo on second call", async () => {
    const { addSubtaskAction, toggleSubtaskAction } = await import("@/server/actions/subtasks");
    const added = await addSubtaskAction({ taskId: testTaskId, title: "Toggle twice" });
    if (!added.ok) throw new Error("setup failed");

    await toggleSubtaskAction(added.data.id);
    const result = await toggleSubtaskAction(added.data.id);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.status).toBe("todo");
  });

  it("deleteSubtaskAction — deletes owned subtask", async () => {
    const { addSubtaskAction, deleteSubtaskAction } = await import("@/server/actions/subtasks");
    const added = await addSubtaskAction({ taskId: testTaskId, title: "Delete me" });
    if (!added.ok) throw new Error("setup failed");

    const result = await deleteSubtaskAction(added.data.id);
    expect(result.ok).toBe(true);
  });

  it("toggleSubtaskAction — returns not_found for nonexistent subtask", async () => {
    const { toggleSubtaskAction } = await import("@/server/actions/subtasks");
    const result = await toggleSubtaskAction("nonexistent");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("not_found");
  });
});
