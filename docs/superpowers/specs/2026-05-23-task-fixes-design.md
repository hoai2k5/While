# Task Fixes — Design Spec
**Date:** 2026-05-23  
**Scope:** 4 independent improvements to the task panel & edit modal  
**Status:** Approved

---

## 1. Drag-and-Drop Order Persists After Reload

### Problem
`lib/db/queries/tasks.ts` sorts by `asc(tasks.priority)` first, then `asc(tasks.sortOrder)`. After a page reload, "high" priority tasks always float to the top regardless of the user's drag order — destroying the visual arrangement they set.

Additionally, `reorderTasksAction` was called inside `setLocalTasks(prev => { ... })`, which is a side effect inside a React state updater — illegal in React and triggering the "Cannot update a component (`Router`) while rendering `TaskPanel`" console error.

### Fix
**`lib/db/queries/tasks.ts`**
- Remove `asc(tasks.priority)` from the `orderBy` clause.
- New order: `asc(tasks.sortOrder), asc(tasks.createdAt)` — user drag order is authoritative.
- Rename the prepared statement from `get_today_tasks_v2` to `get_today_tasks_v3` (new name required when query changes).

**`components/today/task-panel.tsx`** — `handleDragEnd` (already fixed in this session)
- Compute `reordered` using `arrayMove(localTasks, ...)` outside the state updater.
- Call `setLocalTasks(reordered)` then `reorderTasksAction(...)` as two sequential statements — never inside a state updater callback.

### Success criteria
- Dragging task B above task A → reload → task B still above task A.
- No Router console error on drag.

---

## 2. Inline Priority Toggle (★ Star)

### Problem
Priority is set only through the edit modal. Users cannot quickly promote/demote tasks between "high" and "normal" without opening a modal.

### Design
- Each task card in the task panel shows a ★ star icon in its right area.
- **State:** `high` priority → filled golden star. `normal` priority → dimmed/outline star.
- **Click:** Toggles priority between `"high"` and `"normal"` optimistically in local state, then calls `updateTaskPriorityAction` in the background.
- **Guard:** Maximum 3 "high" priority tasks. If `priorityTasks.length >= 3` and user tries to promote a 4th task, show a brief inline message "Đủ 3 rồi" (auto-hides after 1.5 s). No hard block — just inform.
- **Visual feedback:** Star hover shows a gentle scale-up (token: `spring.soft`). "Đủ 3 rồi" fades in below the star.

### New Server Action
**`server/actions/tasks.ts`** — `updateTaskPriorityAction`
```
input: { taskId: string, priority: "high" | "normal" }
auth → validate → UPDATE tasks SET priority = $1 WHERE id = $2 AND userId = $3
returns: { ok: true } | { ok: false, error: string }
```

### Success criteria
- Click ★ on a normal task → becomes high, star fills.
- Click ★ on a high task → reverts to normal, star dims.
- Promoting a 4th task → "Đủ 3 rồi" appears, star does not fill.
- Priority change persists after reload.

---

## 3. Task List Scroll Limit with Gradient Fade

### Problem
Creating many tasks makes the task panel grow unboundedly — the list pushes other layout elements down or off screen.

### Design
- The task list area gets a **fixed max height** (e.g., `max-h-[420px]`, adjust to fit the layout).
- `overflow-y: auto` (scrollable), hidden scrollbar (`scrollbar-none`).
- A **gradient fade** is rendered at the bottom of the scroll container when there is overflow content:
  - Semi-transparent gradient from `transparent` → `var(--color-bg)`, ~48px tall.
  - Positioned `absolute bottom-0`, `pointer-events-none` so it doesn't block clicks.
  - Only visible when `scrollHeight > clientHeight` (detect via `useRef` + `ResizeObserver` or a simple `onScroll` flag).
- No hard creation limit — users can still create more tasks; the panel just scrolls.

### Success criteria
- 3 tasks → no scroll, no gradient.
- 6+ tasks → scroll appears, gradient visible at bottom.
- Gradient disappears when user scrolls to the very bottom.

---

## 4. Edit Modal Improvements

### 4a. Tags — Chip Input with Autocomplete

**Problem:** Tags are a free-text field. Users don't know what tags they've used before and easily create inconsistent names ("cong viec" vs "công việc").

**Design:**
- Replace the `tagsInput` text field with a **chip input** component.
- Existing tags render as removable chips (pill badges with ✕).
- An inline text input after the chips lets the user type a new tag.
- As the user types, a **dropdown** appears with matching suggestions from their tag history (case-insensitive, prefix match).
- Pressing **Enter** or clicking a suggestion adds the tag as a chip.
- Clicking ✕ on a chip removes that tag.
- Suggestions come from a `getTagSuggestions(userId): string[]` query that returns all distinct tags the user has ever used.

**Data flow:**
- `TodayLayout` (Server Component) calls `getTagSuggestions(userId)` and passes `tagSuggestions: string[]` as a prop down to `TaskEditModal`.
- Zero runtime cost — fetched once on page load.

**`lib/db/queries/tasks.ts`** — new query:
```ts
export const getTagSuggestions = async (userId: string): Promise<string[]>
// SELECT DISTINCT unnest(tags) FROM tasks WHERE userId = $1 ORDER BY 1
```

### 4b. Subtask "＋" Button

**Problem:** Adding a subtask requires pressing Enter in the input field. No visible affordance — users don't discover this.

**Design:**
- Add a **visible "＋" button** to the right of the subtask title input.
- Button is styled like a small icon button (same pattern as other icon buttons in the modal).
- Clicking it calls `handleAddSubtask()` — identical logic to the existing Enter handler.
- The Enter key shortcut remains active alongside the button.

### Success criteria
- Tag chip: typing "cô" → dropdown shows "công việc", "cô bé". Click → chip added.
- Pressing Enter also adds chip.
- Clicking ✕ on chip → chip removed.
- Subtask ＋ button visible and functional.
- Tags and subtasks persist after save.

---

## Architecture Notes

- All Server Actions follow the existing pattern: auth → Zod validate → mutate → return `{ ok, data } | { ok, error }`.
- No new npm dependencies. Chip input is built from Tailwind + shadcn/ui primitives.
- `getTagSuggestions` uses Drizzle's `sql` template for `unnest(tags)` — not a raw SQL string.
- Priority toggle uses optimistic update: local state changes immediately; rollback on server error (show brief error toast).
- All user-facing strings in Vietnamese; internal logs in English.

---

## Files Changed (Expected)

| File | Change |
|---|---|
| `lib/db/queries/tasks.ts` | Fix `orderBy`, rename prepared stmt, add `getTagSuggestions` |
| `server/actions/tasks.ts` | Add `updateTaskPriorityAction` |
| `components/today/task-panel.tsx` | Star toggle UI + guard, gradient scroll area |
| `components/today/today-layout.tsx` | Pass `tagSuggestions` prop |
| `components/task/task-edit-modal.tsx` | Chip input for tags, ＋ button for subtasks |
| `lib/validation/tasks.ts` | Add `updatePrioritySchema` |
