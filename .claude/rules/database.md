# Database rules

## Schema

- Schema lives in `lib/db/schema/*.ts`, one file per table group.
- Use Postgres native types: DATE, JSONB, TEXT[].
- `reflection` and `theme_variant` columns are JSONB. Everything else relational.
- Use `cuid2` for IDs. All timestamps stored UTC.
- `date` field on Day is DATE (no timezone), computed from user's timezone.

## Every query must filter by `user_id`

There is no RLS. A missing `user_id` filter is a security bug.

```ts
// lib/db/queries/tasks.ts
export const getTodayTasks = async (userId: string, dayId: string) => {
  return db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.dayId, dayId)))
    .orderBy(tasks.slot);
};
```

Every query function takes `userId` as its first arg and filters by it. No exceptions.

## Hot queries use prepared statements

```ts
export const getTodayTasksPrepared = db
  .select()
  .from(tasks)
  .where(and(eq(tasks.userId, sql.placeholder("userId")), eq(tasks.dayId, sql.placeholder("dayId"))))
  .prepare("get_today_tasks");
```

Use prepared statements for the today view, calendar month view.

## Indexes

Add an index when you write a query that filters/sorts on a column. Don't wait for slowness.

## Migrations

- **Never edit a past migration.** Always create a new one: `pnpm db:generate`.
- Inspect the generated SQL before applying. Confirm it matches intent.
- If destructive: use a 2-step migration (add new → backfill → switch reads → drop old).
- Commit schema + migration + query changes together in one PR.

## Time — one source of truth

- All timestamps stored UTC.
- "Today" is computed from `user.timezone`, not the server clock.
- Use `lib/time/` helpers exclusively. **No `new Date()` outside that folder for date arithmetic.**

## Where code lives

- All DB reads/writes go through `lib/db/queries/*` or `server/services/*`.
- Mutations go through Server Actions in `server/actions/`.
- Never write raw SQL strings — use Drizzle's query builder.
