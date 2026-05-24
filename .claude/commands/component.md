---
description: Scaffold a new component following project conventions.
---

Create a component for: $ARGUMENTS

Delegate to `ui-designer` + read `.claude/skills/WHILE-DESIGN-CONTEXT.md`. The component should:
- Live in `components/<domain>/` (task, reflection, theme, motion)
- Use design tokens, not hardcoded values
- Be a Server Component by default; add `"use client"` only if needed
- Export named (not default)
- Have a basic Testing Library test if it has interactivity
