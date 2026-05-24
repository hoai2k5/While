---
description: Refactor safely with invariants, following .claude/workflow/refactor.md.
---

Refactor: $ARGUMENTS

Follow `.claude/workflow/refactor.md`:
1. State the invariants that must hold after the refactor.
2. Identify the smallest sequence of commits that each keep tests green.
3. Implement step by step. Run `pnpm test` between each step.
4. Diff is clean, tests green.

If you spot a behavior change opportunity, FLAG it but do not include it in this refactor.
