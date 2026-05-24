---
description: Implement a feature end-to-end, following the workflow in .claude/workflow/feature.md.
---

Implement: $ARGUMENTS

Follow `.claude/workflow/feature.md`:
1. Read relevant SPEC.md section
2. Plan (files, DB, tests) — wait for OK
3. Implement in chunks, running typecheck/test between
4. Verify
5. Summarize

Use subagents when appropriate:
- DB schema/migration → invoke `database-architect`
- UI component → invoke `ui-designer`
- Tests → invoke `test-author`
- Final pass → invoke `reviewer`
