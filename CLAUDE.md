# CLAUDE.md — While

**While** is a calm, ritual-based task & reflection web app. Users choose 3 important tasks each morning, work on them, then reflect each evening. The product is opinionated: **3 tasks/day, no more**. Every interaction should feel like a quiet morning café — unhurried, intentional, natural. Read `.claude/SPEC.md` for the full product vision.

---

## Reading order

**Always read at session start:**
- `/CLAUDE.md` (this file)
- `.claude/rules/00-golden-rules.md`

**Read when relevant to the task:**
- `.claude/SPEC.md` — before implementing any feature
- `.claude/phase-1.md` — current phase checklist
- `.claude/rules/coding-style.md` — TypeScript, components, naming
- `.claude/rules/database.md` — Drizzle, migrations, queries
- `.claude/rules/ui-ux.md` — design tokens, animation, layout
- `.claude/rules/security.md` — auth, validation, data access
- `.claude/workflow/00-overview.md` — full workflow guide
- `.claude/learning/` — past decisions, gotchas, open backlog

Skills auto-load based on their triggers — no manual reading needed.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, RSC, Server Actions) |
| UI | Tailwind v4 + shadcn/ui (copy-in, never npm install) |
| Animation | Framer Motion |
| Auth | Auth.js v5 (Next-Auth) |
| DB | PostgreSQL + Drizzle ORM |
| Validation | Zod (shared client + server) |
| State | TanStack Query (server) + Zustand (UI only) |
| Drag-drop | dnd-kit |
| Testing | Vitest + Testing Library + Playwright |

Don't introduce a new dependency without justifying why an existing one can't do it.

---

## Non-negotiable rules

Details in `.claude/rules/`. These 10 apply to every change:

1. **Think before coding** — state assumptions, surface tradeoffs, ask before guessing.
2. **Simplicity first** — minimum code that solves the problem. No speculative features.
3. **Surgical changes** — touch only what the task requires. Match existing style.
4. **Server-first** — default Server Components. `"use client"` only for interactivity/state.
5. **Every DB query filters `user_id`** — no exceptions. Missing filter = security bug.
6. **Server Actions return `{ ok, data } | { ok, error }`** — never throw across the boundary.
7. **No raw spring numbers** — use `motion/tokens.ts` presets. Calm > snappy.
8. **No hardcoded colors** — use CSS variable tokens from `app/globals.css`.
9. **Zod-parse every Server Action input** — auth check first, validate second, mutate third.
10. **User-facing strings in Vietnamese. Internal logs in English.**

---

## Repository layout

```
app/(auth)/           login, register, callback
app/(app)/            today/, calendar/, insights/, search/, settings/
app/(marketing)/      landing page
components/ui/        shadcn primitives (owned source — edit when needed)
components/task/      TaskCard, TaskSlot, TaskForm, ...
components/reflection/ PromptCard, ReflectionForm, ...
components/theme/     GradientBackground, ThemeProvider, ...
components/motion/    Bloom, Drift, ... + tokens.ts
lib/db/               schema, queries, migrations
lib/auth/             Auth.js config
lib/time/             timezone helpers (use exclusively, no raw new Date())
lib/validation/       Zod schemas (shared client + server)
server/actions/       Server Actions (mutations)
server/services/      Business logic
tests/                unit/, integration/, e2e/
.claude/              rules/, workflow/, learning/, agents/, commands/, skills/
```

---

## Workflow

See `.claude/workflow/00-overview.md`. Slash commands: `/plan`, `/feature`, `/migrate`, `/component`, `/refactor`, `/review`.

**Subagents** (invoke via Agent tool or slash commands):
- `database-architect` — schema, migrations, queries in `lib/db/`
- `ui-designer` — components, animation, visual polish
- `test-author` — unit, integration, e2e tests
- `reviewer` — final pass before commit/PR

Full setup guide: `.claude/CLAUDE-CODE-SETUP.md`

---

## Things to NEVER do

- ❌ Add a feature not in `SPEC.md` without flagging the scope change
- ❌ Skip `user_id` filter in any DB query
- ❌ Use `any` to silence TypeScript
- ❌ `npm install` a UI library — use shadcn/ui primitives
- ❌ Write raw SQL strings — use Drizzle's query builder
- ❌ Use `new Date()` or `Date.now()` outside `lib/time/` for date arithmetic
- ❌ Push to `main` without preview-deploying
- ❌ Add gamification (points, badges, levels) — streak is the only nudge
- ❌ Inline `transition={{ stiffness: X }}` with raw numbers in Framer Motion
- ❌ Edit a past migration — always `pnpm db:generate` a new one
---
