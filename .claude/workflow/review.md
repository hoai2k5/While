# Code review workflow

Invoke the `reviewer` subagent (`.claude/agents/reviewer.md`). It will check:

## Reviewer checklist

- [ ] Every DB query filters by `user_id`?
- [ ] Server Action has Zod validation + auth check at top?
- [ ] No `any` used to silence TypeScript?
- [ ] No hardcoded colors — only CSS variable tokens?
- [ ] No inline raw spring/transition numbers in Framer Motion?
- [ ] User-facing strings in Vietnamese, internal logs in English?
- [ ] Feature exists in SPEC.md? Scope matches? If not, flagged as scope change?
- [ ] `prefers-reduced-motion` handled in any new animation?
- [ ] Tests cover happy path + at least 1 failure path?
- [ ] `pnpm typecheck` green?
- [ ] `pnpm lint` green?
- [ ] `pnpm test` green?

## Output format

Numbered list of issues, each with:
- **Severity**: `blocker` or `nit`
- **Location**: file:line
- **Issue**: what's wrong
- **Fix**: suggested correction
