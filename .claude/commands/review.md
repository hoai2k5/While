---
description: Review current branch against project standards before commit/PR.
---

Delegate to the `reviewer` subagent. Show me:
1. Output of `git diff main...HEAD --stat`
2. Reviewer's checklist results (from `.claude/workflow/review.md`)
3. Any blockers I should fix before commit
4. Suggested commit message (conventional commits style)
