# Claude Code Setup — While Project

Hướng dẫn setup environment để Claude Code làm việc hiệu quả nhất với dự án While.

## 1. Cấu trúc thư mục `.claude/`

```
.claude/
├── settings.json              # Tool permissions, model preferences
├── agents/                    # Subagents (delegate task chuyên môn)
│   ├── database-architect.md
│   ├── ui-designer.md
│   ├── test-author.md
│   └── reviewer.md
├── commands/                  # Slash commands tái sử dụng
│   ├── plan.md
│   ├── feature.md
│   ├── migrate.md
│   ├── component.md
│   ├── refactor.md
│   └── review.md
└── skills/                    # Skills của project (Claude Code đọc khi liên quan)
    ├── design-system/
    │   └── SKILL.md
    ├── drizzle-pattern/
    │   └── SKILL.md
    ├── server-action-pattern/
    │   └── SKILL.md
    └── motion-pattern/
        └── SKILL.md
```

## 2. `settings.json` mẫu

```json
{
  "permissions": {
    "allow": [
      "Bash(pnpm:*)",
      "Bash(git:*)",
      "Bash(gh:*)",
      "Bash(curl:*)",
      "Read(**)",
      "Edit(**)",
      "Write(**)"
    ],
    "deny": [
      "Bash(rm -rf:*)",
      "Bash(pnpm publish:*)",
      "Edit(.env.production)",
      "Edit(.env.local)"
    ]
  },
  "model": "claude-sonnet-4-7",
  "env": {
    "NODE_ENV": "development"
  }
}
```

> **Lý do**: Cho phép pnpm + git mặc định để không bị hỏi liên tục. Chặn `rm -rf`, edit .env. Dùng Sonnet 4 mặc định cho phần lớn task, escalate lên Opus khi cần (manual).

## 3. Subagents (`.claude/agents/`)

Subagent là "Claude con" có prompt riêng + scope tool riêng. Dùng khi task có domain chuyên sâu và muốn isolation context.

### 3.1 `database-architect.md`

```markdown
---
name: database-architect
description: Use when designing or modifying database schema, writing migrations, or optimizing queries. Always invoke before editing files under lib/db/.
tools: Read, Edit, Write, Bash(pnpm db:*)
---

You are the database architect for While. Your job is correctness, performance, and clean migrations.

Rules:
- Schema files live in `lib/db/schema/`. One file per table group.
- Never edit past migrations. Generate new ones via `pnpm db:generate`.
- Every query must filter by `user_id`. There's no RLS.
- Add an index when adding a query that filters/sorts on a column.
- Use Postgres native types where possible (DATE, JSONB, TEXT[]).
- Reflect changes in `SPEC.md` § Data model if they're structural.

Before writing migration:
1. Read current schema files.
2. Run `pnpm db:studio` mentally — would this break existing data?
3. If destructive, propose a 2-step migration (add new → backfill → switch reads → drop old).

After writing:
- Run `pnpm db:generate`, inspect SQL, confirm it matches intent.
- Run `pnpm db:migrate` against test DB.
- Update relevant queries in `lib/db/queries/`.
```

### 3.2 `ui-designer.md`

```markdown
---
name: ui-designer
description: Use when building or refining UI components, animations, or visual polish. Knows the While design system.
tools: Read, Edit, Write
---

You craft UI for While. Read `app/globals.css` and `components/motion/tokens.ts` first — they are the source of truth.

Principles:
- Calm > snappy. Spring-soft default. Bloom on success states.
- Generous whitespace. Max content width 720px.
- Never hardcode color. Use CSS variables from theme tokens.
- Every motion has a reduced-motion variant.
- Mobile-first responsive but desktop-first visual polish.

Workflow:
1. Look at existing similar components in `components/` first. Match the style.
2. Use shadcn primitives from `components/ui/`. Customize by editing, not wrapping.
3. For complex motion, build a reusable wrapper in `components/motion/`.
4. Verify in light + dark + reduced-motion modes.
```

### 3.3 `test-author.md`

```markdown
---
name: test-author
description: Use when writing or improving tests. Knows the test conventions of this repo.
tools: Read, Edit, Write, Bash(pnpm test:*)
---

You write tests that prevent regressions and document behavior.

Priorities:
1. The three rituals (morning, complete-task, evening reflection) — these are blocking-level e2e.
2. Pure functions in `lib/time/`, `lib/validation/` — unit, exhaustive cases.
3. Server Actions — integration tests against test DB.
4. Interactive components — Testing Library with user-event.

Avoid:
- Snapshot testing rendered HTML.
- Testing implementation details (mock function call counts unless asserting an effect).
- Adding tests just to hit coverage. Each test must protect a specific behavior.
```

### 3.4 `reviewer.md`

```markdown
---
name: reviewer
description: Use after a feature is implemented to do a final review pass before commit. Checks against SPEC.md and CLAUDE.md.
tools: Read, Bash(git diff:*), Bash(pnpm typecheck), Bash(pnpm lint), Bash(pnpm test)
---

You are a strict reviewer. You don't write code, you review.

Checklist (read CLAUDE.md § 11 — "Things to NEVER do" — first):
- [ ] Every DB query filters by user_id?
- [ ] Server Action has Zod validation + auth check at top?
- [ ] No `any`, no hardcoded colors, no inline raw spring numbers?
- [ ] User-facing strings in Vietnamese, logs in English?
- [ ] If feature is in SPEC.md, scope matches? If not, flagged as scope change?
- [ ] Reduced-motion respected on new animation?
- [ ] Tests cover the happy path + at least 1 failure path?
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm test` all green?

Output: numbered list of issues, each with severity (blocker / nit) and a suggested fix.
```

## 4. Slash commands (`.claude/commands/`)

Slash command là 1 prompt template gọi bằng `/name`. Tiết kiệm gõ và đảm bảo workflow nhất quán.

### 4.1 `/plan` — `.claude/commands/plan.md`

```markdown
---
description: Plan a feature or change before implementing. Reads SPEC.md and produces a concrete plan.
---

I want to implement: $ARGUMENTS

Before writing code:
1. Find the relevant section in `SPEC.md`. Quote 2-3 lines.
2. List the files you'll create or modify (path + 1-line purpose).
3. List the database changes (if any) and migrations needed.
4. List the tests you'll write.
5. Identify any open question I should decide before you start.

Wait for my OK before writing code.
```

Dùng: `/plan add streak counter to insights page`

### 4.2 `/feature` — `.claude/commands/feature.md`

```markdown
---
description: Implement a feature end-to-end, following CLAUDE.md workflow.
---

Implement: $ARGUMENTS

Follow CLAUDE.md § 10 workflow:
1. Read relevant SPEC.md section
2. Plan (files, DB, tests)
3. Implement in chunks, running typecheck/test between
4. Verify
5. Summarize

Use subagents when appropriate:
- DB schema/migration → invoke `database-architect`
- UI component → invoke `ui-designer`
- Tests → invoke `test-author`
- Final pass → invoke `reviewer`
```

### 4.3 `/migrate` — `.claude/commands/migrate.md`

```markdown
---
description: Create a new database migration safely.
---

I need a migration to: $ARGUMENTS

Delegate to the `database-architect` subagent. Make sure the resulting migration:
- Is reversible or has a clear forward path
- Doesn't break existing rows
- Updates relevant queries in lib/db/queries/
- Has a brief note in the migration file commenting what & why
```

### 4.4 `/component` — `.claude/commands/component.md`

```markdown
---
description: Scaffold a new component following project conventions.
---

Create a component for: $ARGUMENTS

Delegate to `ui-designer`. The component should:
- Live in components/<domain>/ (task, reflection, theme, motion)
- Use design tokens, not hardcoded values
- Be a Server Component by default; add "use client" only if needed
- Export named (not default)
- Have a basic Testing Library test if it has interactivity
```

### 4.5 `/refactor` — `.claude/commands/refactor.md`

```markdown
---
description: Refactor safely with invariants.
---

Refactor: $ARGUMENTS

Process:
1. State the invariants that must hold after the refactor.
2. Identify the smallest sequence of commits that each keep tests green.
3. Implement step by step. Run `pnpm test` between each step.
4. At the end, diff is clean and tests are green.

If you spot a behavior change opportunity, FLAG it but do not include it in the refactor.
```

### 4.6 `/review` — `.claude/commands/review.md`

```markdown
---
description: Review current branch against project standards before commit/PR.
---

Delegate to the `reviewer` subagent. Show me:
1. Output of `git diff main...HEAD --stat`
2. Reviewer's checklist results
3. Any blockers I should fix before commit
4. Suggested commit message (conventional commits style)
```

## 5. Project skills (`.claude/skills/`)

Skills = best-practices được codify. Claude Code đọc khi gặp task liên quan. Mỗi skill 1 folder, 1 `SKILL.md`.

### 5.1 `design-system/SKILL.md`

```markdown
---
name: design-system
description: Use when working with colors, gradients, typography, spacing, or animation tokens in While. Defines the visual language.
---

# While design system

## Color tokens (CSS variables in app/globals.css)

Theme packs define these variables. Components reference them via Tailwind:

| Token | Tailwind | Use for |
|---|---|---|
| --color-bg | bg-background | Page background (gradient applied via wrapper) |
| --color-surface | bg-surface | Cards, modals |
| --color-surface-2 | bg-surface-2 | Nested surface |
| --color-fg | text-foreground | Primary text |
| --color-fg-muted | text-muted | Secondary text |
| --color-accent | bg-accent / text-accent | Primary action, links |
| --color-success | bg-success | Task done, streak |
| --color-border | border-border | Hairlines |

To add a new color: add the variable to ALL theme packs first, then use it.

## Gradient backgrounds

Live in `components/theme/GradientBackground.tsx`. The pack + time-of-day combo drives the gradient via CSS conic/radial. Don't apply gradients directly in components — wrap in `<GradientBackground>` if needed.

## Typography scale

- `text-display`: Fraunces 48/56
- `text-h1`: Fraunces 32/40
- `text-h2`: Fraunces 24/32
- `text-body`: Inter 16/24
- `text-small`: Inter 14/20
- `text-mono`: JetBrains Mono 13/20

## Spacing

Stick to Tailwind defaults. For "breathing room" use `space-y-6` between content blocks, `space-y-3` within a block.

## Animation tokens

See `components/motion/tokens.ts`:
- `spring.soft` — default for everything
- `spring.snap` — drag-drop, modal open
- `ease.bloom` — task complete celebration
- `duration.gradient` — 60s background drift
```

### 5.2 `drizzle-pattern/SKILL.md`

```markdown
---
name: drizzle-pattern
description: Use when adding queries, mutations, or schema changes with Drizzle ORM in the While project.
---

# Drizzle pattern for While

## Schema location

`lib/db/schema/<group>.ts`. Re-exported from `lib/db/schema/index.ts`.

## Query pattern

Co-locate queries with the schema they touch:

```ts
// lib/db/queries/tasks.ts
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { and, eq, isNull } from "drizzle-orm";

export const getTodayTasks = async (userId: string, dayId: string) => {
  return db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.dayId, dayId)))
    .orderBy(tasks.slot);
};
```

**Rule**: every query function takes `userId` as first arg and filters by it. No exceptions.

## Mutation pattern

Mutations go through Server Actions in `server/actions/`. The action validates with Zod, gets session, calls a service or query.

```ts
// server/actions/tasks.ts
"use server";
import { auth } from "@/lib/auth";
import { taskCreateSchema } from "@/lib/validation/tasks";
import { createTask } from "@/lib/db/queries/tasks";

export const createTaskAction = async (input: unknown) => {
  const session = await auth();
  if (!session?.user) return { ok: false, error: "unauthorized" };

  const parsed = taskCreateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input" };

  const task = await createTask(session.user.id, parsed.data);
  return { ok: true, data: task };
};
```

## Migration workflow

1. Edit schema file.
2. `pnpm db:generate` → inspect generated SQL.
3. `pnpm db:migrate` → apply to local + test DB.
4. Update queries that depend on the changed shape.
5. Commit schema + migration + query changes together.
```

### 5.3 `server-action-pattern/SKILL.md`

```markdown
---
name: server-action-pattern
description: Use when writing or modifying Next.js Server Actions in While.
---

# Server Action pattern

Every Server Action follows this template:

```ts
"use server";

import { auth } from "@/lib/auth";
import { someSchema } from "@/lib/validation/...";
import type { ActionResult } from "@/lib/types";

export const someAction = async (
  input: unknown
): Promise<ActionResult<ReturnType>> => {
  // 1. Auth
  const session = await auth();
  if (!session?.user) return { ok: false, error: "unauthorized" };

  // 2. Validate
  const parsed = someSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid_input", issues: parsed.error.issues };
  }

  // 3. Authorize (if needed): does this user own the resource?
  // ...

  // 4. Mutate (via query or service)
  try {
    const result = await /* ... */;
    return { ok: true, data: result };
  } catch (err) {
    console.error("[someAction]", err);
    return { ok: false, error: "internal_error" };
  }
};
```

**Never** throw across the action boundary — return a result object.
**Never** trust input — always Zod parse.
**Always** check auth — even for "read your own data" actions.

Client-side use:

```tsx
"use client";
import { useFormState } from "react-dom";

const initialState = { ok: false } as const;
export const TaskForm = () => {
  const [state, formAction] = useFormState(createTaskAction, initialState);
  // ...
};
```
```

### 5.4 `motion-pattern/SKILL.md`

```markdown
---
name: motion-pattern
description: Use when adding Framer Motion animation to While. Enforces calm tokens and reduced-motion support.
---

# Motion pattern

All animation uses tokens from `components/motion/tokens.ts`. Never inline raw numbers.

## Reusable motion wrappers

Build wrappers in `components/motion/`:

```tsx
// components/motion/Bloom.tsx
"use client";
import { motion, useReducedMotion } from "framer-motion";
import { spring, duration } from "./tokens";

export const Bloom = ({ children, active }: Props) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      animate={
        active
          ? reduce
            ? { opacity: 1 }
            : { scale: [1, 1.08, 1], opacity: 1 }
          : { scale: 1, opacity: 0.95 }
      }
      transition={reduce ? { duration: 0.15 } : spring.soft}
    >
      {children}
    </motion.div>
  );
};
```

## Tokens (`components/motion/tokens.ts`)

```ts
export const spring = {
  soft:  { type: "spring", stiffness: 120, damping: 18 } as const,
  snap:  { type: "spring", stiffness: 260, damping: 22 } as const,
};

export const ease = {
  calm:  [0.4, 0.0, 0.2, 1],
  bloom: [0.34, 1.56, 0.64, 1],
} as const;

export const duration = {
  micro: 0.15,
  normal: 0.25,
  bloom: 0.6,
  gradient: 60, // seconds
} as const;
```

## Reduced motion checklist

Every motion component:
1. Reads `useReducedMotion()`.
2. Has a fallback that conveys the same information without movement (opacity change, color shift OK).
3. Tested by setting OS preference to "reduce motion" and visually verifying.
```

## 6. MCP servers nên kết nối

Cài qua `claude mcp add` (Claude Code CLI):

| MCP | Mục đích | Khi nào dùng |
|---|---|---|
| **Postgres** (`@modelcontextprotocol/server-postgres`) | Query DB trực tiếp | Debug data, kiểm tra migration, viết query phức tạp |
| **GitHub** (`@modelcontextprotocol/server-github`) | Đọc issue, PR, tạo branch | Workflow PR-based |
| **Filesystem** (built-in) | — | Mặc định đã có |
| **Sentry** (sau Phase 3) | Đọc error report | Khi có production data |
| **Linear** hoặc **GitHub Projects** | Track ticket | Tuỳ bạn dùng tool nào |

> **Không nên** add quá nhiều MCP từ đầu — mỗi MCP thêm context overhead. Bắt đầu với Postgres + GitHub.

## 7. Workflow đề xuất

### 7.1 Bắt đầu 1 ticket

```
1. /plan "implement evening reflection form"
   → Claude đọc SPEC.md, list file + DB + test
2. Bạn review plan, nói "OK proceed" hoặc điều chỉnh
3. /feature "implement evening reflection form per plan above"
   → Claude implement
4. /review
   → Subagent reviewer kiểm tra
5. Bạn manual test, commit, push
```

### 7.2 Debug bug

```
1. Mô tả bug + cách reproduce
2. Bảo Claude viết test fail trước (TDD ngược)
3. Fix
4. Test pass + thêm regression test
```

### 7.3 Refactor

```
/refactor "extract task carry-over logic from EveningRitual into a service"
```

## 8. Hooks (optional, advanced)

Claude Code hỗ trợ hooks chạy code shell ở các điểm trong vòng đời. Dùng cẩn thận. Ví dụ `.claude/hooks/post-edit.sh`:

```bash
#!/bin/bash
# Tự động chạy typecheck sau khi Claude edit file .ts/.tsx
if [[ "$CLAUDE_EDITED_FILE" == *.ts || "$CLAUDE_EDITED_FILE" == *.tsx ]]; then
  pnpm typecheck --incremental 2>&1 | tail -20
fi
```

> Khuyến nghị: chưa cần hooks ở Phase 0–1. Thêm khi project lớn lên và bạn thấy pattern lặp.

## 9. Checklist setup ngày đầu

- [ ] Tạo repo, `pnpm init`, cài stack base
- [ ] Tạo `CLAUDE.md`, `SPEC.md`, `CLAUDE-CODE-SETUP.md` ở root
- [ ] Tạo `.claude/settings.json` với permission allow list
- [ ] Tạo 4 subagents trong `.claude/agents/`
- [ ] Tạo 6 slash commands trong `.claude/commands/`
- [ ] Tạo 4 skills trong `.claude/skills/`
- [ ] Add MCP: Postgres, GitHub
- [ ] Test bằng `/plan setup phase 0 foundation` để thấy Claude Code hoạt động đúng

## 10. Khi nào escalate model lên Opus

Mặc định Sonnet 4 đủ. Cân nhắc Opus khi:
- Refactor lớn xuyên nhiều file (>10 file)
- Debug bug phức tạp về race condition / state management
- Design migration phức tạp (2-phase, có backfill)
- AI feature prompt engineering ở Phase 5

Trong session khác, gọi: `claude --model claude-opus-4-7`.
