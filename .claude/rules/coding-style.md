# Coding style

## TypeScript

- Strict mode. No `any` — use `unknown` + narrow.
- Filenames: `kebab-case.tsx` components, `camelCase.ts` utilities.
- Component names PascalCase. Hook names start with `use`.
- Export named, not default — except `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`.
- No barrel files (`index.ts` re-exports) outside `components/ui/`. They hurt tree-shaking in RSC.
- Prefer `const` arrow functions: `export const TaskCard = (...) => { ... }`.

## React / Next.js

- Default to Server Components. Add `"use client"` only for interactivity, browser APIs, or state.
- Mutations go through Server Actions, not API routes (unless a public/typed API surface is needed).
- Forms submit via Server Actions with `useFormState` + `useFormStatus`.

## Server Actions pattern

```ts
"use server";

import { auth } from "@/lib/auth";
import { someSchema } from "@/lib/validation/...";

export const someAction = async (input: unknown) => {
  // 1. Auth
  const session = await auth();
  if (!session?.user) return { ok: false, error: "unauthorized" };

  // 2. Validate
  const parsed = someSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid_input", issues: parsed.error.issues };

  // 3. Mutate (via query or service)
  const result = await someQuery(session.user.id, parsed.data);
  return { ok: true, data: result };
};
```

Actions return `{ ok: true, data } | { ok: false, error }`. **Never throw across the boundary.**

## Components

- shadcn/ui primitives live in `components/ui/`. Treat as owned source — edit when needed.
- Domain components are dumb where possible: pass data + callbacks, no internal fetching.
- Animation lives in `components/motion/` as reusable wrappers (`<Bloom>`, `<Drift>`, ...).

## Tailwind

- Use design tokens from `app/globals.css`. Don't hardcode colors.
- If a token is missing, add it to all theme packs first, then use it.
- No magic numbers in animation — use `motion/tokens.ts` presets.

## Comments

Default: no comments. Add one only when the WHY is non-obvious (hidden constraint, subtle invariant,
workaround for a specific bug). Never describe WHAT the code does — names already do that.
