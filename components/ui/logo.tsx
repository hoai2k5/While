/**
 * While logo — uses /public/images/logo_dark-removebg-preview.png
 * White W mark on transparent background — works on dark/glass surfaces.
 * Usage: <WhileLogo size={32} /> or <WhileWordmark size={32} />
 */

import Image from "next/image";

type LogoProps = {
  /** Square side length in px (default 32) */
  size?: number;
  /** Override font size for the "While" text in WhileWordmark (default: size * 0.55) */
  textSize?: number;
  className?: string;
};

/** The W icon mark only */
export const WhileLogo = ({ size = 32, className }: LogoProps) => (
  <Image
    src="/images/logo_dark-removebg-preview.png"
    alt="While"
    width={size}
    height={size}
    className={className}
    style={{ objectFit: "contain", flexShrink: 0 }}
    priority
  />
);

/** Icon + "While" wordmark side by side */
export const WhileWordmark = ({ size = 32, textSize, className }: LogoProps) => (
  <span
    className={className}
    style={{ display: "inline-flex", alignItems: "center", gap: size * 0.32 }}
  >
    <WhileLogo size={size} />
    <span
      style={{
        fontFamily: "var(--font-heading)",
        fontSize: textSize ?? size * 0.55,
        fontWeight: 300,
        color: "rgba(255,255,255,0.82)",
        letterSpacing: "0.04em",
        lineHeight: 1,
      }}
    >
      While
    </span>
  </span>
);
