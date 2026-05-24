# Open questions (backlog)

From SPEC.md § 10 — decisions needed before implementing related features.

---

## 1. Streak freeze policy

**Question**: Does the streak have a "freeze" 1–2 days/month? (Reduces pressure, avoids breaking on busy days)
**Options**:
- No freeze (strict — every day counts)
- Fixed freeze (e.g. 2 skips/month, auto-applied)
- User-configurable freeze count in settings
**Stakes**: Affects `Streak` schema + carry-over flow. Decide before Phase 2 (streak engine).

---

## 2. Hard limit on important tasks

**Question**: Can users have > 3 important task slots when they really want to?
**Principle**: No — this is the product's core constraint.
**But**: Does the UX have an escape hatch (e.g. "overflow" slot with a gentle warning)?
**Stakes**: Affects slot rendering + backend validation. **Decide before Phase 1 task CRUD.**

---

## 3. Time block semantics

**Question**: Is time block a hard schedule (blocks calendar) or a soft hint?
**Decision direction**: Soft hint — SPEC.md calls it "thanh thời gian mềm" (soft time bar).
**Action needed**: Confirm in UI labels (no "Calendar block" language). No calendar integration in scope.
**Stakes**: Low — just needs consistent labeling in UI.

---

## 4. Reflection gate

**Question**: Is reflection required before the day rolls over, or can it be skipped?
**Options**:
- Required (strict) — can't start tomorrow without completing reflection
- Optional with reminder — CTA shown, but skippable
- Optional with streak impact — skipping reflection breaks streak
**Stakes**: Core to evening ritual UX. **Decide before Phase 1 evening ritual.**

---

## 5. Free vs Pro tier

**Question**: What does the free tier limit? Are AI features pro-only, or quota-based?
**Decision direction**: All features free during development. Add tiers later if needed.
**Stakes**: Architecture impact if auth tiers added later. Low priority for MVP.
