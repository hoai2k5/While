# Recording decisions and gotchas

When you make a non-obvious decision or discover a gotcha, record it in `.claude/learning/`.

## Decisions (`decisions.md`)

Format:
```
## [Decision title]
**Date**: YYYY-MM-DD
**Context**: Why did this come up?
**Decision**: What was chosen?
**Alternatives**: What was rejected and why?
**Consequences**: What does this mean going forward?
```

When to record: any architectural choice that wasn't obvious, a rejected alternative that
might seem appealing later, or a constraint discovered during implementation.

## Gotchas (`gotchas.md`)

Format:
```
## [Gotcha title]
**Symptom**: What seemed wrong?
**Root cause**: What actually happened?
**Fix**: What resolved it?
**Prevention**: How to avoid it next time?
```

When to record: any bug that took > 30 min to diagnose, any surprising behavior from a
library or framework, any "I almost did X but Y" moments.

## Backlog (`backlog.md`)

Open questions that need a decision before being implemented. See the current list —
resolve each before building the relevant feature.
