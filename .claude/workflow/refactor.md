# Refactor workflow

1. **State invariants** — what must hold before and after? (test suite green, no behavior change)
2. **Plan smallest steps** — identify the minimal commit sequence where each keeps tests green.
3. **Implement step by step** — run `pnpm test` between each commit.
4. **Spot behavior changes** — FLAG them but do NOT include in the refactor PR.
5. **Verify** — diff is clean, tests green, no behavior change introduced.

## What a clean refactor looks like

- Tests pass before → tests pass after (same assertions, different implementation)
- No feature additions or bug fixes mixed in
- Commit message says "refactor" not "fix" or "add"
- If you found a bug during the refactor: fix it in a separate commit, clearly labeled
