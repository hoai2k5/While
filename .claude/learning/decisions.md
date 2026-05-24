# Architectural decisions

---

## PostgreSQL over SQLite

**Date**: 2026-05-13
**Context**: Choosing the database for While.
**Decision**: PostgreSQL.
**Alternatives rejected**:
- SQLite — limited concurrent users, no JSONB, no native full-text search (needed Phase 3 reflection search).
**Consequences**: Requires Docker Compose locally. Compatible with Vercel Postgres / Supabase for production.

---

## Drizzle ORM over Prisma

**Date**: 2026-05-13
**Context**: Choosing the ORM layer.
**Decision**: Drizzle ORM.
**Alternatives rejected**:
- Prisma — heavier runtime, slower query builder, migration model less transparent (Prisma Migrate generates opaque shadow DB).
**Consequences**: Schema is TypeScript-first. Migrations are plain SQL (inspectable). Query builder is explicit, not magic.

---

## Auth.js v5 over custom auth

**Date**: 2026-05-13
**Context**: Authentication strategy.
**Decision**: Auth.js (Next-Auth) v5.
**Alternatives rejected**:
- Custom JWT — more code, more attack surface.
- Clerk — external vendor dependency, cost at scale.
**Consequences**: CSRF handled by Auth.js. Session via `auth()` function. Supports Google OAuth + email/password out of the box.

---

## No barrel files (except components/ui/)

**Date**: 2026-05-13
**Context**: Module organization strategy.
**Decision**: No `index.ts` re-exports except in `components/ui/`.
**Why**: Barrel files hurt tree-shaking in Next.js RSC — they force the bundler to include all exports even when only one is used. Also makes file navigation less direct.
**Consequences**: Imports are verbose (full paths) but explicit. IDEs handle this fine with path aliases.

---

## >3 important tasks — strict hard limit, no escape hatch

**Date**: 2026-05-14
**Context**: Phase 1 Pre-flight open question — whether users can exceed 3 task slots.
**Decision**: Strict hard limit. Server rejects slot assignment when 3 slots are filled. UI never renders a 4th slot. No override UI.
**Why**: This is the product's core constraint. Adding an escape hatch would undermine the "choose 3 and commit" ritual.
**Consequences**: Slot validation enforced at Server Action level (return `{ ok: false, error: "slot_limit_reached" }` if all 3 are taken).

---

## Reflection gate — optional with reminder

**Date**: 2026-05-14
**Context**: Phase 1 Pre-flight open question — whether reflection is required before the next day starts.
**Decision**: Optional with reminder. CTA shown prominently after 19:00, but skippable. Not completing reflection does not block tomorrow.
**Why**: Strict gate creates friction and pressure that conflicts with the calm, unhurried tone. The product earns engagement through quality, not coercion.
**Consequences**: Evening reflection has no blocking gate. Day rollover is time-based only. Streak is unaffected by missing reflection (streak counts task completion, not reflection).

---

## Time block — soft hint, not calendar integration

**Date**: 2026-05-14
**Context**: Phase 1 Pre-flight open question — whether time blocks reserve calendar slots.
**Decision**: Soft hint. Displayed as a gentle visual bar beside the task, labeled in a way that suggests preferred time, not scheduled commitment.
**Why**: SPEC.md calls it "thanh thời gian mềm". Calendar integration is explicitly out of scope.
**Consequences**: No iCal/Google Calendar sync. UI avoids language like "blocked" or "scheduled". Labels use "khoảng" (around) language.

---

## Unlimited tasks + auto-TOP3 highlight over hard slot limit

**Date**: 2026-05-17
**Context**: Phase 1 redesign — whether to keep the strict 3-slot system or allow unlimited tasks.
**Decision**: Unlimited tasks with a `priority` column (high/normal). UI highlights the top 3 high-priority tasks in a separate section. No DB-level enforcement — UI shows a soft warning when a 4th task is starred as high priority.
**Why**: The original slot system forced an artificial structure at creation time. Users think about importance dynamically throughout the day. The priority star lets them change their mind without re-slotting. The "max 3 high" nudge is still present, but it's a suggestion not a hard gate — consistent with the calm, unhurried tone.
**Consequences**: `slot` column kept for backward compat but no longer written. New `task_priority` enum column (`high`|`normal`, default `normal`). `getDayWithTasks` sorts by `priority ASC, createdAt ASC` (alphabetically 'high' < 'normal' → natural sort works). `assignTaskToSlotAction` kept server-side for compat but removed from UI.

---

## Tomorrow Planner — Option A (tasks in tomorrow's Day record)

**Date**: 2026-05-17
**Context**: How to store tomorrow-planned tasks — JSONB in reflection vs separate task rows.
**Decision**: Option A — create real Task rows pointing to tomorrow's Day record (`dayId = tomorrow.id`, `slot = null`, `priority = normal`, `status = todo`). The `reflection.tomorrow` text field becomes an optional freeform notes area below the task list.
**Why**: Using real task rows means tomorrow's backlog loads automatically on the next day — no migration or special handling needed. It reuses the existing `getOrCreateToday` + task create flow already established by `carryOverTaskAction`.
**Consequences**: `createTomorrowTaskAction` mirrors carryOver logic. TomorrowPlanner maintains optimistic local state; on page refresh the tasks appear in tomorrow's normal section.

---

## TanStack Query + Zustand (not a single state solution)

**Date**: 2026-05-13
**Context**: Client-side state management.
**Decision**: TanStack Query for server state, Zustand for UI-only state.
**Why**: Server state (tasks, reflections) needs cache invalidation, background refetch, optimistic updates — TanStack Query is purpose-built. UI state (modal open, drag state) is ephemeral and local — Zustand is simpler.
**Alternatives rejected**: Redux (too heavy), SWR (less feature-rich than TQ), single Zustand store (conflates server + UI state).
