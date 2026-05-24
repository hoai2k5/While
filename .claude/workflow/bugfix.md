# Bug fix workflow

1. **Reproduce** — write a failing test if possible. If not, document exact reproduction steps.
2. **Find root cause** — don't patch symptoms. Trace the actual broken invariant.
3. **Fix** — minimal change that addresses the root cause.
4. **Add regression test** — a test that fails before the fix and passes after.
5. **Verify** — `pnpm typecheck` + `pnpm test` green. Run e2e if the bug touched a ritual flow.

## Common pitfalls to check

- Missing `user_id` filter in a query (security + data isolation bug)
- Time computed from server clock instead of `user.timezone` (wrong "today")
- Server Action throwing instead of returning `{ ok: false, error }` (breaks client error handling)
- Animation skipping reduced-motion check (a11y regression)
