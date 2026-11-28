import React from "react";

type LogoProps = {
  className?: string;
  size?: "sm" | "md" | "lg";
};

/**
 * Canonical BROVER Jengger Mark (Figma Node 5:16):
 * - 3 vertical bars (Batang 1..3): semicircular top (tl=4, tr=4), sharp bottom-left (bl=0),
 *   rounded bottom-right (br=4), representing a rooster comb (jengger) + audio level meter.
 * - Warm Sekam bowl base (5:20): w=32, h=7 at y=40.5 with tl=2, tr=2, bl=30, br=30.
 */
function JenggerSvg({
  barFill,
  className = "",
  ariaLabel,
}: {
  barFill: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <svg
      viewBox="0 0 32 47.5"
      fill="none"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={className}
    >
      {/* Batang 1 (5:17): x=0, y=12.8, w=8, h=24, tl=4 tr=4 br=4 bl=0 */}
      <path
        d="M0 16.8A4 4 0 0 1 8 16.8V32.8A4 4 0 0 1 4 36.8H0Z"
        fill={barFill}
      />
      {/* Batang 2 (5:18): x=12, y=0, w=8, h=36.8, tl=4 tr=4 br=4 bl=0 */}
      <path
        d="M12 4A4 4 0 0 1 20 4V32.8A4 4 0 0 1 16 36.8H12Z"
        fill={barFill}
      />
      {/* Batang 3 (5:19): x=24, y=8, w=8, h=28.8, tl=4 tr=4 br=4 bl=0 */}
      <path
        d="M24 12A4 4 0 0 1 32 12V32.8A4 4 0 0 1 28 36.8H24Z"
        fill={barFill}
      />
      {/* Sekam (5:20): x=0, y=40.5, w=32, h=7, tl=2 tr=2 br=30 bl=30 */}
      <path
        d="M0.4375 40.5H31.5625A0.4375 0.4375 0 0 1 32 40.9375A6.5625 6.5625 0 0 1 25.4375 47.5H6.5625A6.5625 6.5625 0 0 1 0 40.9375A0.4375 0.4375 0 0 1 0.4375 40.5Z"
        fill="var(--accent-sekam)"
      />
    </svg>
  );
}

export function LogoMark({ className = "", size = "md" }: LogoProps) {
  const dims =
    size === "sm"
      ? "w-6 h-[36px]"
      : size === "lg"
        ? "w-12 h-[71px]"
        : "w-10 h-[59px]";

  return (
    <JenggerSvg
      barFill="var(--text-brand)"
      className={`shrink-0 ${dims} ${className}`}
    />
  );
}

export function LogoAppIcon({
  className = "",
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const box =
    size === "sm"
      ? "size-11 rounded-[10px]"
      : size === "lg"
        ? "size-24 rounded-[22px]"
        : "size-16 rounded-[15px]";

  return (
    <div
      className={`bg-[#1D4A36] flex items-center justify-center shrink-0 ${box} ${className}`}
    >
      <JenggerSvg
        barFill="#FFFFFF"
        ariaLabel="BROVER Icon"
        className="w-[46%] h-[68%]"
      />
    </div>
  );
}

export function LogoHorizontal({
  reversed = false,
  size = "md",
  className = "",
}: {
  reversed?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const barFill = reversed ? "var(--text-on-brand)" : "var(--text-brand)";
  const textColor = reversed
    ? "text-[var(--text-on-brand)]"
    : "text-[var(--text-brand)]";
  const gapClass =
    size === "sm" ? "gap-2.5" : size === "lg" ? "gap-3.5" : "gap-3";
  const iconSize =
    size === "sm"
      ? "w-[22px] h-[33px]"
      : size === "lg"
        ? "w-8 h-[47.5px]"
        : "w-[26px] h-[39px]";
  const textSize =
    size === "sm"
      ? "text-[24px] leading-[30px] tracking-[-0.96px]"
      : size === "lg"
        ? "text-[44px] leading-[52px] tracking-[-1.76px]"
        : "text-[28px] leading-[34px] tracking-[-1.12px]";

  return (
    <div
      className={`inline-flex items-center ${gapClass} select-none ${className}`}
    >
      <JenggerSvg
        barFill={barFill}
        className={`shrink-0 translate-y-[2%] ${iconSize}`}
      />
      <span className={`font-display font-extrabold ${textSize} ${textColor}`}>
        brover
      </span>
    </div>
  );
}

export function LogoStacked({
  reversed = false,
  size = "md",
  className = "",
}: {
  reversed?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const barFill = reversed ? "var(--text-on-brand)" : "var(--text-brand)";
  const textColor = reversed
    ? "text-[var(--text-on-brand)]"
    : "text-[var(--text-brand)]";
  const iconSize =
    size === "sm"
      ? "w-8 h-[47.5px]"
      : size === "lg"
        ? "w-12 h-[71px]"
        : "w-10 h-[59px]";
  const textSize =
    size === "sm"
      ? "text-[24px] leading-[30px] tracking-[-0.96px]"
      : size === "lg"
        ? "text-[36px] leading-[44px] tracking-[-1.44px]"
        : "text-[32px] leading-[40px] tracking-[-1.28px]";

  return (
    <div
      className={`inline-flex flex-col items-center gap-2.5 select-none ${className}`}
    >
      <JenggerSvg barFill={barFill} className={`shrink-0 ${iconSize}`} />
      <span className={`font-display font-bold ${textSize} ${textColor}`}>
        brover
      </span>
    </div>
  );
}
