# Phase 1 — Core Daily Loop

> **Goal:** One user can complete one full day — pick 3 tasks, work them, reflect.
> **Definition of done:** Dev can self-use it for 7 consecutive days without writing more code.
> **Prerequisite:** Phase 0 (Foundation) complete — auth works, deploy works, gradient renders.

Mark `[x]` as you complete. Each top-level item is roughly one focused session.

---

## 0. Pre-flight (before any code)

- [x] Phase 0 is actually done (auth, deploy, base layout, design tokens all work)
- [x] Decide open questions that block Phase 1 (see `.claude/learning/backlog.md`):
  - [x] >3 tasks: strict or escape hatch?
  - [x] Time block: hard schedule or soft hint?
  - [x] Reflection: required or skippable?
- [x] Run `confidence-check` skill on Phase 1 as a whole
- [x] Create branch `feat/phase-1-core-loop` (or per-feature branches)

---

## 1. Database schema — Day, Task, Subtask

Invoke `database-architect` subagent + `postgres-patterns` skill.

- [x] `lib/db/schema/days.ts` — Day table (id, userId, date, reflection JSONB, reflectedAt, timestamps)
- [x] `lib/db/schema/tasks.ts` — Task table (id, userId, dayId nullable, title, description, slot, timeBlock, tags[], status, completedAt, carriedFromDayId, timestamps)
- [x] `lib/db/schema/subtasks.ts` — Subtask table (id, taskId, title, status, order)
- [x] `lib/db/schema/index.ts` — re-export all
- [x] Indexes: `tasks(userId, dayId)`, `tasks(userId, status)`, `days(userId, date)` unique
- [x] `onDelete: cascade` on all user references
- [x] `pnpm db:generate` → review SQL
- [x] `pnpm db:migrate` → apply local + test DB
- [x] Update SPEC.md § Data model if anything changed
- [x] Commit: `feat(db): add day, task, subtask schema`

---

## 2. Validation schemas

- [x] `lib/validation/tasks.ts` — taskCreateSchema, taskUpdateSchema, subtaskSchema
- [x] `lib/validation/days.ts` — reflectionSchema (lessons, gratitude, tomorrow, custom[])
- [x] Export inferred types
- [x] Unit test: valid input passes, invalid input fails with right issues
- [x] Commit: `feat(validation): add task and day Zod schemas`

---

## 3. Queries — read layer

Invoke `database-architect`. All queries filter by `userId`.

- [x] `lib/db/queries/days.ts` — getDay, getOrCreateToday, getDayWithTasks
- [x] `lib/db/queries/tasks.ts` — getTodayTasks, getTask, getBacklog
- [x] `lib/db/queries/subtasks.ts` — getSubtasks (or via relation)
- [x] `lib/time/` — getTodayInTimezone, dateToDateString helpers
- [x] Unit test queries against test DB
- [x] Commit: `feat(db): add day and task queries`

---

## 4. Server Actions — write layer

Invoke `server-action-pattern` skill. Each action: auth check → Zod parse → mutate → result.

- [x] `server/actions/tasks.ts`:
  - [x] createTaskAction
  - [x] updateTaskAction
  - [x] completeTaskAction (sets status + completedAt)
  - [x] deleteTaskAction
  - [x] assignTaskToSlotAction (slot 1/2/3 or null)
- [x] `server/actions/subtasks.ts`:
  - [x] addSubtaskAction
  - [x] toggleSubtaskAction
  - [x] deleteSubtaskAction
- [x] `server/actions/reflections.ts`:
  - [x] saveReflectionAction
- [x] Integration tests for each action (auth fail, invalid input, happy path)
- [x] Commit per group: `feat(task): add task Server Actions`, etc.

---

## 5. Motion foundation

- [x] `components/motion/tokens.ts` — spring.soft, spring.snap, ease.calm, ease.bloom, durations
- [x] `components/motion/bloom.tsx` — Bloom wrapper (with reduced-motion variant)
- [x] `components/motion/fade.tsx` — Fade wrapper
- [x] Verify reduced-motion fallback works (toggle OS setting)
- [x] Commit: `feat(motion): add motion tokens and base wrappers`

---

## 6. Task components

Invoke `ui-designer` subagent + `bencium-innovative-ux-designer` skill + read `.claude/skills/WHILE-DESIGN-CONTEXT.md`.

- [x] `components/task/task-card.tsx` — display: title, description, time block, tags, subtask progress, complete checkbox
- [x] `components/task/task-card-skeleton.tsx` — loading state (fade, not spinner)
- [x] `components/task/task-form.tsx` — create/edit form (Server Action + useFormState)
- [x] `components/task/task-slot.tsx` — a slot (empty state or filled with TaskCard)
- [x] `components/task/subtask-list.tsx` — inline expandable subtasks
- [x] Completion triggers Bloom animation
- [x] All keyboard-accessible, focus visible, touch targets ≥ 44px
- [x] Commit per component

---

## 7. Today view — `/today`

- [x] `app/(app)/today/page.tsx` — Server Component, gets session + today's data
- [x] 3-slot layout (per `.claude/skills/WHILE-DESIGN-CONTEXT.md`)
- [x] Empty slots show "add task" affordance
- [x] Filled slots show TaskCard
- [x] `app/(app)/today/loading.tsx` — skeleton
- [x] `app/(app)/today/error.tsx` — error boundary
- [x] "Begin day" soft CTA when 3 slots filled (gradient brightens)
- [x] Manual test: create task → assign to slot → complete → see bloom
- [x] Commit: `feat(today): add /today 3-slot view`

---

## 8. Evening reflection

- [x] `components/reflection/prompt-card.tsx` — single prompt + textarea
- [x] `components/reflection/reflection-form.tsx` — Lessons / Gratitude / Tomorrow + custom prompts
- [x] `components/reflection/add-custom-prompt.tsx` — add/remove custom prompt
- [x] Reflection form appears after configurable evening time (default 19:00)
- [x] Submitting saves via saveReflectionAction
- [x] "Close day" transition (closing-book feel → night mode)
- [ ] Commit: `feat(reflection): add evening reflection form`

---

## 9. Carry-over flow

- [x] On day close, unfinished tasks → modal: "Carry to tomorrow? / Drop? / Back to backlog?"
- [x] `server/actions/tasks.ts` → carryOverTaskAction (creates new task, sets carriedFromDayId)
- [x] `components/task/carry-over-modal.tsx`
- [ ] Manual test: leave task incomplete → close day → carry → appears tomorrow
- [ ] Commit: `feat(task): add carry-over flow`

---

## 10. Phase 1 integration & E2E

Invoke `test-author` subagent.

- [x] E2E: morning ritual — log in, see /today, create + assign 3 tasks
- [x] E2E: during day — tick a task, see it marked done
- [x] E2E: evening ritual — fill reflection, submit, day closes
- [x] E2E: carry-over — incomplete task carries to next day
- [x] All unit + integration + e2e green
- [x] `pnpm build` passes
- [ ] Deploy to Vercel preview, smoke test there
- [ ] Commit: `test(phase-1): add e2e for the three rituals`

---

## 11. Phase 1 wrap-up

- [ ] Self-use checklist: use the app for real for 7 days
- [ ] Capture learnings in `.claude/learning/` (gotchas, patterns, decisions)
- [ ] Update `.claude/learning/backlog.md` with anything deferred
- [ ] Review SPEC.md — does Phase 1 match what was built? Update if drifted.
- [ ] Merge `feat/phase-1-core-loop` → main
- [ ] Tag: `git tag phase-1-complete`
- [ ] Write `phase-2.md` checklist (backlog + drag-drop + push)

---

## Definition of Done — Phase 1

All must be true:

- [ ] Can log in (email/password + Google)
- [ ] Can create a task with description, time block, tags, subtasks
- [ ] Can assign exactly 3 tasks to today's slots
- [ ] Can complete a task and see the bloom animation
- [ ] Can write evening reflection (3 guided prompts + custom)
- [ ] Unfinished tasks carry over to next day
- [ ] All three rituals have passing E2E tests
- [ ] Deployed to Vercel, works in production
- [ ] Dev has self-used it for 7 consecutive days

---

## Notes / scratchpad

<!-- Use this space during Phase 1 for quick notes, then migrate to .claude/learning/ -->