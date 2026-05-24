"use client";

type Props = { name: string; size?: number; className?: string };

export const Icon = ({ name, size = 14, className }: Props) => (
  <i
    className={`fi-rr-${name}${className ? " " + className : ""}`}
    style={{ fontSize: size }}
    aria-hidden
  />
);
