# While — Design Context
# Đặt file này ở .claude/skills/WHILE-DESIGN-CONTEXT.md
# Bencium UX Designer đọc file này khi generate UI cho While

## Product personality

While là một **ritual app** — không phải todo app. Cảm giác như ngồi trong quán cà phê yên tĩnh sáng sớm. Mỗi interaction phải reinforcement triết lý đó.

Keywords: **calm · intentional · natural · breathing room · unhurried**

Anti-keywords: ~~urgent · overwhelming · gamified · corporate~~

---

## Color system

Colors come from CSS variables only. Never hardcode. Variables defined per theme pack in `app/globals.css`.

**3 theme packs** (user chọn 1):

```
Pack A — Sunrise→Sunset (đổi theo giờ thật)
  Dawn  (5–8h):    peach #FFDAB9 + lavender #E6E6FA
  Morning (8–12h): sky #87CEEB + warm white #FFFEF7
  Noon (12–16h):   pale gold #FFD700/40 + sage #B2C2A8
  Dusk (16–19h):   coral #FF7F6B + apricot #FBCEB1
  Night (19–24h):  indigo #4B0082 + deep violet #1A0033
  Late (0–5h):     midnight #191970 + slate #708090

Pack B — Four Seasons
  Spring: pink blossom #FFB7C5 + spring green #90EE90
  Summer: turquoise #40E0D0 + sand #F4D03F
  Autumn: amber #FFBF00 + rust #B7410E
  Winter: ice blue #B0E0E6 + pearl #F0EAD6

Pack C — Landscape (user chọn 1 variant)
  Forest:  moss #8FBC8F + bark #795548 + sun ray #FFF176
  Sea:     turquoise #40E0D0 + foam #F5F5F5 + sand #E8D5A3
  Mountain:granite #9E9E9E + alpine #4CAF50 + snow #F5F5F5
  Desert:  terracotta #E2725B + dune #D4B896 + sage #B2C2A8
```

---

## Typography

```
Display/Heading:  Fraunces (serif, warm) — cho tiêu đề, số lớn
Body:             Inter — nội dung thông thường
Mono:             JetBrains Mono — timestamp, tags, code
```

**Size scale:**
- `text-display`: 48px/56px Fraunces — tên ngày, số streak lớn
- `text-h1`: 32px/40px Fraunces — section headers
- `text-h2`: 24px/32px Fraunces — task titles
- `text-body`: 16px/24px Inter
- `text-small`: 14px/20px Inter — labels, helpers
- `text-mono`: 13px/20px JetBrains Mono

**Bencium anti-patterns ALREADY APPLIED**: Inter là body font (not heading). Fraunces là distinctive serif — không phải AI-default. No Roboto. No Space Grotesk.

---

## Animation personality

While animations phải cảm giác như **nature** — không phải app.

```
Bloom (task complete):   scale 1→1.08→1, duration 600ms, cubic-bezier(0.34, 1.56, 0.64, 1)
Spring soft (hover):     stiffness 120, damping 18 — default for all interactions
Spring snap (drag):      stiffness 260, damping 22 — drag-drop, modal
Gradient drift:          60s background shift — imperceptible, like sunset
Page transition:         fade + slight upward drift, 250ms ease
```

**Motion mantra**: "Breathing room, not bouncing room." Spring-soft always. Bloom only on success states (task done, reflection submitted). Never decorative spinning/loading unless blocking.

**Reduced motion**: every component has a fallback. Check `prefers-reduced-motion`.

---

## Layout principles

```
Max content width:  720px — generous breathing room
Card style:         glassmorphism light (backdrop-blur: 12px, opacity: 0.7)
Border radius:      12px cards, 8px inputs, 9999px tags/badges
Spacing rhythm:     space-y-6 between blocks, space-y-3 within block
Shadow:             soft, warm — shadow-warm not shadow-cold
```

**3-slot layout** (Today view):
```
┌─────────────────────────────────┐
│  Today — [Date]          [Menu] │   ← header minimal
├─────────────────────────────────┤
│  Slot 1: [Task card]            │
│  Slot 2: [Task card]            │
│  Slot 3: [Task card]            │
├─────────────────────────────────┤
│  Backlog ↓ (collapsed)          │   ← secondary
└─────────────────────────────────┘
```

---

## Design anti-patterns for While

These break the product's soul — never do them:

- ❌ Red/orange urgency colors for task states
- ❌ Progress bars with percentage numbers (tạo anxiety)
- ❌ Notification badges with numbers > 3
- ❌ Bold/uppercase "COMPLETE" or "DONE" labels (too aggressive)
- ❌ Dense lists without breathing space
- ❌ Modal stack more than 1 deep
- ❌ Skeleton loaders spinning — use subtle fade instead
- ❌ Confetti/heavy celebration — Bloom animation is enough
- ❌ Dark mode đột ngột — chỉ đổi khi theme pack requires (đêm)

---

## Accessibility baseline

Per SPEC.md: WCAG AA. Specific requirements:
- Contrast ratio ≥ 4.5:1 for body text, 3:1 for large text
- All interactive elements keyboard-accessible
- Focus visible: `focus-visible:ring-2 ring-offset-2` minimum
- Touch targets ≥ 44px
- Reduced motion: all animations have CSS `@media (prefers-reduced-motion)` fallback
- No color-only information (always add text/icon alongside color cue)

---

## Reference apps

**Good inspiration** (screenshot and analyze these):
- Things 3 — task card spacing, completion state, typography
- Calm app — background, breathing, onboarding
- Bear app — text editor feel, warm typography
- Day One — daily entry, reflection mode

**Anti-inspiration** (don't make While look like these):
- Todoist — too corporate, too dense
- Linear — too sharp/cold
- Jira — obvious reasons

---

## How to use with Bencium skill

When asking Claude to design a While component:

```
"Using bencium-innovative-ux-designer and the While design context,
design the TaskCard component for the Today view.
The card should show: title, optional description, time block,
tags, subtask progress, and a completion checkbox."
```

For consistency checks:
```
"Using bencium-controlled-ux-designer and the While design context,
review this TaskForm component against the design system."
```
