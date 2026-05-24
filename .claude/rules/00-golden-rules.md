# 00 — Golden Rules

Always-on. Apply to every change, every session. No exceptions.

## Think before coding

Don't assume. Don't hide confusion. Surface tradeoffs.

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them — don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## Simplicity first

Minimum code that solves the problem. Nothing speculative.

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## Surgical changes

Touch only what you must. Clean up only your own mess.

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it — don't delete it.
- Remove imports/variables/functions that YOUR changes made unused.

Every changed line must trace directly to the user's request.

## Goal-driven execution

Define success criteria. Loop until verified.

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. "Make it work" requires constant clarification.

## While-specific workflow

When implementing a feature:
1. Read `.claude/SPEC.md` — find the relevant section, quote 1–2 lines to confirm scope.
2. Plan: list files + DB changes + tests. Wait for ack on non-trivial tasks.
3. Implement in small, reviewable chunks. Run `pnpm typecheck` and `pnpm test` between chunks.
4. Verify: show what to test manually. If e2e exists, run it.
5. Summarize: changed files, decisions taken, anything deferred.

For bugs: reproduce first (failing test if possible) → find root cause → fix + regression test.
For refactors: state invariants → make changes in commits that each pass tests.
