import React from "react";

type LogoProps = {
  className?: string;
  size?: "sm" | "md" | "lg";
};

/**
 * BROVER Logo Anatomy (Figma Node 5:48):
 * 3 rounded vertical bars = rooster comb (jengger) + audio level meter (snoring detection).
 * Warm brown base = rice husk bedding floor (lantai sekam).
 */
export function LogoMark({ className = "", size = "md" }: LogoProps) {
  const dims =
    size === "sm"
      ? "w-8 h-9"
      : size === "lg"
        ? "w-14 h-16"
        : "w-10 h-[55px]";

  return (
    <svg
      viewBox="0 0 40 57"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${dims} ${className}`}
    >
      <rect x="0" y="16" width="10" height="30" rx="5" fill="var(--bg-brand)" />
      <rect x="15" y="0" width="10" height="46" rx="5" fill="var(--bg-brand)" />
      <rect x="30" y="10" width="10" height="36" rx="5" fill="var(--bg-brand)" />
      <path
        d="M0 52.5C0 51.1193 1.11929 50 2.5 50H37.5C38.8807 50 40 51.1193 40 52.5C40 54.9853 37.9853 57 35.5 57H4.5C2.01472 57 0 54.9853 0 52.5Z"
        fill="var(--accent-sekam)"
      />
    </svg>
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
      ? "size-11 rounded-[12px]"
      : size === "lg"
        ? "size-24 rounded-[22px]"
        : "size-16 rounded-[16px]";

  return (
    <div
      className={`bg-[var(--bg-brand)] flex items-center justify-center shrink-0 ${box} ${className}`}
    >
      <svg
        viewBox="0 0 44 62"
        fill="none"
        aria-label="BROVER Icon"
        className="w-[46%] h-[63%]"
      >
        <rect x="0" y="17.6" width="11" height="33" rx="5.5" fill="var(--text-on-brand)" />
        <rect x="16.5" y="0" width="11" height="50.6" rx="5.5" fill="var(--text-on-brand)" />
        <rect x="33" y="11" width="11" height="39.6" rx="5.5" fill="var(--text-on-brand)" />
        <path
          d="M0 57.5C0 55.9812 1.23122 54.75 2.75 54.75H41.25C42.7688 54.75 44 55.9812 44 57.5C44 59.8472 42.0972 61.75 39.75 61.75H4.25C1.90279 61.75 0 59.8472 0 57.5Z"
          fill="var(--accent-sekam)"
        />
      </svg>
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
  const barFill = reversed ? "var(--text-on-brand)" : "var(--bg-brand)";
  const textColor = reversed
    ? "text-[var(--text-on-brand)]"
    : "text-[var(--text-brand)]";
  const iconSize =
    size === "sm"
      ? "w-6 h-[34px]"
      : size === "lg"
        ? "w-8 h-[46px]"
        : "w-7 h-[40px]";
  const textSize =
    size === "sm"
      ? "text-[24px] leading-[30px] tracking-[-0.96px]"
      : size === "lg"
        ? "text-[40px] leading-[48px] tracking-[-1.6px]"
        : "text-[28px] leading-[34px] tracking-[-1.12px]";

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        viewBox="0 0 32 48"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${iconSize}`}
      >
        <rect x="0" y="12.8" width="8" height="24" rx="4" fill={barFill} />
        <rect x="12" y="0" width="8" height="36.8" rx="4" fill={barFill} />
        <rect x="24" y="8" width="8" height="28.8" rx="4" fill={barFill} />
        <path
          d="M0 42.5C0 41.3954 0.895431 40.5 2 40.5H30C31.1046 40.5 32 41.3954 32 42.5C32 45.2614 29.7614 47.5 27 47.5H5C2.23858 47.5 0 45.2614 0 42.5Z"
          fill="var(--accent-sekam)"
        />
      </svg>
      <span className={`font-display font-extrabold ${textSize} ${textColor}`}>
        brover
      </span>
    </div>
  );
}
