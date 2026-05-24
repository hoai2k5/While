/**
 * Motion tokens — single source of truth for all Framer Motion values.
 * Never write raw spring numbers inline. Import and use these presets.
 *
 * Motion mantra: Calm > snappy. Bloom only on success states.
 */

export const spring = {
  /** Default for all interactions — hover, focus, gentle entrance */
  soft: { type: "spring" as const, stiffness: 120, damping: 18 },
  /** Drag-drop, modals, elements that need to feel grounded */
  snap: { type: "spring" as const, stiffness: 260, damping: 22 },
};

export const ease = {
  /** Standard page/element transitions */
  calm: [0.4, 0.0, 0.2, 1] as [number, number, number, number],
  /** Success bloom — slight overshoot to feel alive, not mechanical */
  bloom: [0.34, 1.56, 0.64, 1] as [number, number, number, number],
};

export const duration = {
  /** Micro-interactions: icon swap, check mark, toggle */
  micro: 0.15,
  /** Standard transitions: fade, slide, page enter */
  normal: 0.25,
  /** Success bloom: task complete, reflection submitted */
  bloom: 0.6,
  /** Background gradient drift — imperceptible, like a real sunset */
  gradient: 60,
};
