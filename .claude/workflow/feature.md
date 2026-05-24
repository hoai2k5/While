# Feature workflow

## Steps

1. **Read SPEC.md** — find the relevant section. Quote 1–2 lines back to confirm scope.
2. **Plan** — produce a bullet list:
   - Files to create or modify (path + 1-line purpose)
   - DB changes and migrations needed
   - Tests to write
   - Open questions to decide before starting
   Wait for user OK before writing code.
3. **Implement in chunks**:
   - DB schema/migration → invoke `database-architect` subagent
   - UI component → invoke `ui-designer` subagent
   - Tests → invoke `test-author` subagent
   - Run `pnpm typecheck` and `pnpm test` between meaningful chunks
4. **Verify** — show what to test manually. If e2e exists, run it.
5. **Summarize** — changed files, decisions taken, anything deferred.
6. **Review** — invoke `reviewer` subagent for final check.

## Invariants to check before marking done

- [ ] Every new DB query filters by `user_id`
- [ ] Server Actions start with auth + Zod parse
- [ ] No hardcoded colors or inline spring numbers
- [ ] Reduced-motion handled in any new animation
- [ ] User-facing strings in Vietnamese, log messages in English
- [ ] `pnpm typecheck` + `pnpm test` green
