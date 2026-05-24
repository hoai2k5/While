# UI / UX rules

## Design tokens

Colors come from CSS variables per theme pack in `app/globals.css`. Components use Tailwind aliases.

| Token | Tailwind class | Use |
|---|---|---|
| `--color-bg` | `bg-background` | Page background |
| `--color-surface` | `bg-surface` | Cards, modals |
| `--color-surface-2` | `bg-surface-2` | Nested surface |
| `--color-fg` | `text-foreground` | Primary text |
| `--color-fg-muted` | `text-muted` | Secondary text |
| `--color-accent` | `bg-accent` / `text-accent` | CTAs, links |
| `--color-success` | `bg-success` | Task done, streak |
| `--color-border` | `border-border` | Hairlines |

To add a new color: add the CSS variable to **all theme packs** first, then use the token.

## Animation — never inline raw numbers

All animation uses tokens from `components/motion/tokens.ts`.

```ts
// tokens.ts
export const spring = {
  soft:  { type: "spring", stiffness: 120, damping: 18 },  // default
  snap:  { type: "spring", stiffness: 260, damping: 22 },  // drag-drop, modal
};
export const ease = {
  calm:  [0.4, 0.0, 0.2, 1],
  bloom: [0.34, 1.56, 0.64, 1],
};
export const duration = {
  micro: 0.15, normal: 0.25, bloom: 0.6, gradient: 60,
};
```

**Never write `transition={{ stiffness: 234 }}` inline.** Import and use tokens.

Motion mantra: **Calm > snappy**. Bloom only on success states. No decorative spinning.

## Reduced motion — mandatory

Every motion component:
1. Reads `useReducedMotion()` from Framer Motion.
2. Has a fallback that conveys the same info without movement (opacity/color change OK).
3. Verify by setting OS "reduce motion" preference.

```tsx
const reduce = useReducedMotion();
<motion.div
  animate={active ? (reduce ? { opacity: 1 } : { scale: [1, 1.08, 1] }) : { opacity: 0.8 }}
  transition={reduce ? { duration: 0.15 } : spring.soft}
/>
```

## Layout

- Max content width: 720px. Generous whitespace.
- Card style: glassmorphism light (backdrop-blur 12px, opacity 0.7).
- Border radius: 12px cards, 8px inputs, 9999px tags/badges.
- Spacing: `space-y-6` between blocks, `space-y-3` within.
- No persistent sidebar. Top navigation minimal.

## Typography

- Heading: **Fraunces** (serif, warm). Not Inter, not Roboto, not Space Grotesk.
- Body: **Inter**.
- Mono (timestamps, tags, code): **JetBrains Mono**.

## Design anti-patterns

These break the product's soul:

- ❌ Red/orange urgency colors for task states
- ❌ Progress bars with percentage numbers (creates anxiety)
- ❌ Bold/uppercase "COMPLETE" or "DONE" labels
- ❌ Dense lists without breathing space
- ❌ Modal stack more than 1 deep
- ❌ Confetti/heavy celebration — Bloom animation is enough
- ❌ Dark mode sudden switch — only when theme pack requires it
- ❌ Gamification elements (badges, points, levels) — streak is the only nudge

## Accessibility baseline

- WCAG AA. Contrast ≥ 4.5:1 body text, 3:1 large text.
- All interactive elements keyboard-accessible.
- Focus visible: `focus-visible:ring-2 ring-offset-2` minimum.
- Touch targets ≥ 44px.
- No color-only information — always add text/icon alongside color cue.
