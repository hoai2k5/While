# Workflow overview

## Slash commands (quick reference)

| Command | What it does |
|---|---|
| `/plan "X"` | Read SPEC.md, list files + DB + tests, wait for OK |
| `/feature "X"` | Implement end-to-end per workflow below |
| `/migrate "X"` | Create DB migration safely via database-architect |
| `/component "X"` | Scaffold component via ui-designer |
| `/refactor "X"` | Refactor safely with invariants |
| `/review` | Final review pass via reviewer subagent |

Full command templates in `.claude/commands/`.

## Subagents (domain specialists)

| Agent | When to invoke |
|---|---|
| `database-architect` | Any schema, migration, or query work in `lib/db/` |
| `ui-designer` | Building or refining UI components, animations, visual polish |
| `test-author` | Writing or improving tests |
| `reviewer` | Final pass before commit/PR |

Full agent prompts in `.claude/agents/`. Setup guide: `.claude/CLAUDE-CODE-SETUP.md`.

## Typical ticket workflow

```
1. /plan "implement X"
   → Claude reads SPEC.md, lists files + DB + tests
2. Review plan, say "OK" or adjust
3. /feature "implement X per plan"
   → Claude implements
4. /review
   → reviewer subagent checks
5. Manual test, commit, push
```

## Workflow detail files

- `feature.md` — feature implementation steps
- `bugfix.md` — bug fix steps
- `refactor.md` — refactor safely with invariants
- `review.md` — review checklist
- `learning.md` — recording decisions and gotchas

## Current phase

See `.claude/phase-1.md` for the Phase 1 checklist and pre-flight items.
