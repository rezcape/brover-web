import React from "react";

/**
 * Route Streaming Skeleton (ui-ux-pro-max compliant):
 * Mirrors the calm Bento structure of Beranda (Hero + Weather, 3 Comfort Cards, Barn Map)
 * using semantic surface & border variables so it adapts automatically to Light & Dark mode.
 */
export default function GlobalLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat halaman kandang"
      className="flex flex-col gap-7 animate-enter"
    >
      {/* Greeting header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div className="flex flex-col gap-2">
          <div className="h-4 w-48 rounded-full bg-[var(--bg-subtle)] animate-pulse" />
          <div className="h-9 w-64 rounded-full bg-[var(--bg-subtle)] animate-pulse" />
        </div>
        <div className="h-11 w-40 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse" />
      </div>

      {/* Hero + Weather row skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5">
        <div className="h-[248px] rounded-[var(--radius-2xl)] bg-[var(--bg-brand)]/20 border border-[var(--border-subtle)] p-7 flex flex-col justify-between animate-pulse">
          <div className="h-6 w-36 rounded-full bg-[var(--bg-subtle)]" />
          <div className="flex flex-col gap-2.5">
            <div className="h-8 w-3/4 rounded-full bg-[var(--bg-subtle)]" />
            <div className="h-4 w-2/3 rounded-full bg-[var(--bg-subtle)]" />
          </div>
          <div className="flex gap-3">
            <div className="h-11 w-36 rounded-full bg-[var(--bg-subtle)]" />
            <div className="h-11 w-32 rounded-full bg-[var(--bg-subtle)]" />
          </div>
        </div>

        <div className="h-[248px] rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-7 flex flex-col justify-between animate-pulse">
          <div className="h-4 w-28 rounded-full bg-[var(--bg-subtle)]" />
          <div className="h-14 w-44 rounded-[16px] bg-[var(--bg-subtle)]" />
          <div className="h-12 w-full rounded-[16px] bg-[var(--bg-subtle)]" />
        </div>
      </div>

      {/* 3 Comfort cards skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-[104px] rounded-[var(--radius-xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex items-center gap-4 animate-pulse"
          >
            <div className="size-13 rounded-full bg-[var(--bg-subtle)] shrink-0" />
            <div className="flex-1 flex flex-col gap-2">
              <div className="h-3.5 w-24 rounded-full bg-[var(--bg-subtle)]" />
              <div className="h-6 w-20 rounded-full bg-[var(--bg-subtle)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
