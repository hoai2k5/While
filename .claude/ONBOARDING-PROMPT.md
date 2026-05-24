# Onboarding Prompt for Claude Code

> Copy-paste the prompt below into Claude Code as your FIRST message in the While repo.
> It tells Claude Code to fix the file structure, reconcile the two CLAUDE.md files,
> and set up its reading order. Run this ONCE before starting Phase 1.

---

## THE PROMPT — copy everything between the lines

---

You are starting work on **While**, a calm ritual-based task & reflection web app. Before we write any feature code, I need you to get the project's configuration in order. Do these steps in sequence and report back after each.

### Step 1: Audit the current structure

Run a directory listing of `.claude/` and the repo root. Identify:
- All `.md` files and where they live
- Any files that seem misplaced
- The two `CLAUDE.md` files (one at root, one inside `.claude/skills/`)

Report what you find before changing anything.

### Step 2: Fix misplaced files

There are files in the wrong location. The correct structure is:

```
/CLAUDE.md                          ← root: the project rules Claude Code auto-reads
/.claude/
  ├── CLAUDE-CODE-SETUP.md          ← env setup guide
  ├── SPEC.md                       ← product spec
  ├── phase-1.md                    ← current phase checklist
  ├── rules/                        ← detailed rules (00-golden-rules, coding-style, etc.)
  ├── workflow/                     ← workflow guides (feature, bugfix, review, etc.)
  ├── learning/                     ← knowledge base (decisions, gotchas, etc.)
  ├── agents/                       ← subagents
  ├── commands/                     ← slash commands
  └── skills/                       ← skills ONLY (no SPEC.md, no CLAUDE.md here)
```

Move any `.md` files that are inside `.claude/skills/` but aren't part of a skill folder
(e.g. `SPEC.md`, `CLAUDE-CODE-SETUP.md`, a stray `CLAUDE.md`) to their correct location above.
`.claude/skills/` should contain ONLY skill folders (each with a `SKILL.md`) plus its own
`README.md`, `WORKFLOW.md`, and `WHILE-DESIGN-CONTEXT.md` helper files.

Use `git mv` so history is preserved. Report what you moved.

### Step 3: Reconcile the two CLAUDE.md files

After Step 2 there may still be content in two places. The RULE:

- **`/CLAUDE.md` (root)** is the single source of truth Claude Code auto-loads. It should be
  CONCISE — a router and the most important always-on rules. It points to detailed files.
- Anything that was in the `.claude/skills/CLAUDE.md` (the misplaced one) that is NOT
  already in root `CLAUDE.md` should be either:
  - merged into root `CLAUDE.md` if it's an always-on rule, OR
  - moved into the appropriate `.claude/rules/*.md` file if it's detailed reference

Then DELETE the misplaced/duplicate `CLAUDE.md`. There must be exactly ONE `CLAUDE.md`,
at the root.

Show me a diff of the final root `CLAUDE.md` before committing.

### Step 4: Optimize the root CLAUDE.md

Rewrite `/CLAUDE.md` so it is lean and acts as a ROUTER. It should contain, in this order:

1. **One-paragraph project description** (what While is)
2. **Reading order** — explicit instructions on which files to read and when:
   ```
   Always read at session start:
   - /CLAUDE.md (this file)
   - .claude/rules/00-golden-rules.md
   
   Read when relevant to the task:
   - .claude/SPEC.md — before implementing any feature
   - .claude/phase-1.md — current phase checklist
   - .claude/rules/<topic>.md — coding-style, git-workflow, database, ui-ux, security
   - .claude/workflow/<type>.md — feature, bugfix, refactor, review, learning
   - .claude/learning/*.md — decisions, gotchas, mistakes, patterns, backlog
   
   Skills auto-load based on their triggers — don't need manual reading.
   ```
3. **Tech stack** (authoritative, brief table)
4. **The non-negotiable rules** — keep only the ~10 most critical. Detailed rules live in
   `.claude/rules/`. Don't duplicate them here, just the golden ones + a pointer.
5. **Repository layout** (brief tree)
6. **Workflow expectations** — point to `.claude/workflow/00-overview.md`
7. **Subagents & skills available** — brief list + when to use, point to setup doc
8. **Things to NEVER do** — the hard prohibitions

Keep it under ~150 lines. It's a recurring token cost on every session — every line must earn its place. Move anything verbose into `.claude/rules/`.

### Step 5: Verify the reading chain

Confirm these cross-references all resolve (no broken pointers):
- Root `CLAUDE.md` → points to `.claude/rules/`, `.claude/workflow/`, `.claude/SPEC.md`, `.claude/phase-1.md`
- `.claude/workflow/00-overview.md` → points to other workflow files + skills + agents
- `.claude/rules/00-golden-rules.md` → is consistent with root `CLAUDE.md` (no contradictions)
- `.claude/SPEC.md` § 10 open questions → match `.claude/learning/backlog.md` open questions

Fix any inconsistency. Report.

### Step 6: Commit

Commit the reorganization in logical chunks:
- `chore: move misplaced files to correct .claude/ locations`
- `refactor(claude-md): reconcile and optimize root CLAUDE.md as router`
- `docs: verify cross-references in .claude/ config`

### Step 7: Summary

Give me a final report:
- Final `.claude/` tree
- What moved, what merged, what was deleted
- Confirmation there's exactly one `CLAUDE.md`
- Any inconsistencies you found and fixed
- Anything you're unsure about — ask, don't guess

Do NOT start Phase 1 work yet. This session is config-only. Once this is done and I've
reviewed it, I'll tell you to start `.claude/phase-1.md`.

---

## END OF PROMPT

---

## After Claude Code finishes this prompt

You should review:
1. The final root `CLAUDE.md` — is it lean and clear?
2. The `.claude/` tree — everything in its place?
3. Only one `CLAUDE.md` exists?

Then for the NEXT session, your starting prompt is simply:

> Read `/CLAUDE.md`, then `.claude/phase-1.md`. Start with Phase 1, item 0 (Pre-flight).
> Follow `.claude/workflow/feature.md` for each item. Let's begin.