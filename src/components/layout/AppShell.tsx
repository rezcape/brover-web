"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Camera,
  ChevronDown,
  House,
  LayoutGrid,
  LineChart,
  Plus,
  Radio,
  WifiOff,
} from "lucide-react";
import { LogoHorizontal } from "@/components/brand/Logo";
import { RoverControlModal } from "@/components/domain/RoverControlSheet";
import { getCycleDayFromDoc, useBroverStore } from "@/lib/store";

const DESKTOP_NAV = [
  { href: "/", label: "Beranda", Icon: House },
  { href: "/temuan", label: "Temuan", Icon: Camera, hasFindingsBadge: true },
  { href: "/tren", label: "Tren & Cuaca", Icon: LineChart },
  { href: "/lainnya", label: "Lainnya", Icon: LayoutGrid },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    barns,
    activeBarnId,
    setActiveBarnId,
    offlineSimulated,
    setOfflineSimulated,
    findings,
  } = useBroverStore();

  const [barnMenuOpen, setBarnMenuOpen] = useState(false);
  const [roverSheetOpen, setRoverSheetOpen] = useState(false);

  const isAuthOrSetup =
    pathname.startsWith("/masuk") ||
    pathname.startsWith("/daftar") ||
    pathname.startsWith("/setup");

  if (isAuthOrSetup) {
    return <>{children}</>;
  }

  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;
  const cycleDay = activeBarn ? getCycleDayFromDoc(activeBarn.docEntryDate) : 18;
  const pendingFindingsCount = activeBarn?.hasSyncedData
    ? findings.filter((f) => f.bucket === "perlu-dicek").length
    : 0;

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      {/* Subtle Offline Banner (Only when offline — 44px touch target on action) */}
      {offlineSimulated && (
        <div
          role="status"
          className="bg-[var(--status-waspada-bg)] border-b border-[var(--status-waspada-solid)]/40 px-4 lg:px-14 py-1.5 flex items-center justify-between gap-3 text-[13px]"
        >
          <div className="flex items-center gap-2 text-[var(--status-waspada-fg)]">
            <WifiOff className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold">Mode tanpa internet</span>
            <span className="hidden sm:inline text-[var(--text-primary)]">
              · Semua data kandang tetap tersimpan aman di HP.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOfflineSimulated(false)}
            className="min-h-11 px-3 rounded-full text-[12px] font-semibold text-[var(--status-waspada-fg)] hover:bg-[var(--status-waspada-solid)]/15 underline transition-colors duration-200 cursor-pointer shrink-0 focus-ring-brand"
          >
            Sambungkan
          </button>
        </div>
      )}

      {/* Mobile Compact Context Header (< 1024px: Brand + 1-Tap Barn Switcher) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/92 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 h-15 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="focus-ring-brand rounded-[var(--radius-sm)] shrink-0"
        >
          <LogoHorizontal size="sm" />
        </Link>

        {activeBarn && (
          <div className="relative">
            <button
              type="button"
              aria-expanded={barnMenuOpen}
              aria-haspopup="listbox"
              onClick={() => setBarnMenuOpen((o) => !o)}
              className="h-11 pl-3.5 pr-3 rounded-full bg-[#F2F5F1] hover:bg-[#E7ECE5] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)] transition-colors duration-200 cursor-pointer focus-ring-brand"
            >
              <span className="max-w-[116px] truncate">{activeBarn.name}</span>
              <span className="text-[12px] font-normal text-[var(--text-secondary)]">
                · H-{cycleDay}
              </span>
              <ChevronDown className="size-4 text-[var(--text-secondary)] shrink-0" />
            </button>

            {barnMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-[20px] bg-white border border-[var(--border-subtle)] elevation-overlay p-2 z-50 flex flex-col gap-1">
                {barns.map((b) => {
                  const selected = b.id === activeBarn.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setActiveBarnId(b.id);
                        setBarnMenuOpen(false);
                      }}
                      className={`w-full min-h-11 px-3 py-2 rounded-[12px] text-left flex items-center justify-between gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand ${
                        selected
                          ? "bg-[var(--hijau-50)] text-[var(--text-brand)]"
                          : "hover:bg-[var(--bg-page)] text-[var(--text-primary)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold truncate">
                          {b.name}
                        </p>
                        <p className="text-[12px] text-[var(--text-secondary)] truncate">
                          {b.birdCount.toLocaleString("id-ID")} ekor
                        </p>
                      </div>
                      {selected && (
                        <span className="size-2 rounded-full bg-[var(--status-aman-solid)]" />
                      )}
                    </button>
                  );
                })}
                <div className="border-t border-[var(--border-subtle)] my-1" />
                <Link
                  href="/setup/kandang"
                  onClick={() => setBarnMenuOpen(false)}
                  className="min-h-11 px-3 py-2 rounded-[12px] text-[13px] font-semibold text-[var(--text-brand)] hover:bg-[var(--hijau-50)] inline-flex items-center gap-2 transition-colors duration-200 focus-ring-brand"
                >
                  <Plus className="size-4" />
                  <span>Tambah kandang</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Desktop Calm Floating Pill Header (>= 1024px) */}
      <div className="hidden lg:block sticky top-4 z-30 px-8 xl:px-12">
        <header className="max-w-[1180px] mx-auto h-[68px] px-6 rounded-full bg-white/90 backdrop-blur-md border border-[var(--border-subtle)] shadow-[0_8px_28px_-12px_rgba(24,34,29,0.08)] flex items-center justify-between gap-4">
          <Link
            href="/"
            className="focus-ring-brand rounded-[var(--radius-sm)] shrink-0"
          >
            <LogoHorizontal size="sm" />
          </Link>

          {/* Quiet Center Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F2F5F1]"
          >
            {DESKTOP_NAV.map(({ href, label, Icon, ...rest }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              const badgeCount =
                "hasFindingsBadge" in rest && rest.hasFindingsBadge
                  ? pendingFindingsCount
                  : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`h-10 px-4 rounded-full inline-flex items-center gap-2 text-[13px] font-semibold transition-colors duration-200 focus-ring-brand ${
                    active
                      ? "bg-white text-[var(--text-brand)] shadow-[0_2px_8px_rgba(24,34,29,0.06)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/50"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                  {badgeCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[var(--status-bahaya-bg)] text-[var(--status-bahaya-fg)] text-[10px] leading-none font-bold">
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Clean Barn Switcher + Rover Button */}
          <div className="flex items-center gap-2.5">
            {activeBarn && (
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={barnMenuOpen}
                  aria-haspopup="listbox"
                  onClick={() => setBarnMenuOpen((o) => !o)}
                  className="h-10 pl-4 pr-3 rounded-full bg-[#F2F5F1] hover:bg-[#E7ECE5] inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)] transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <span>{activeBarn.name}</span>
                  <span className="text-[12px] font-normal text-[var(--text-secondary)]">
                    · Hari {cycleDay}
                  </span>
                  <ChevronDown className="size-3.5 text-[var(--text-secondary)]" />
                </button>

                {barnMenuOpen && (
                  <div
                    onMouseLeave={() => setBarnMenuOpen(false)}
                    className="absolute right-0 mt-2 w-64 rounded-[20px] bg-white border border-[var(--border-subtle)] elevation-overlay p-2 z-50 flex flex-col gap-1"
                  >
                    {barns.map((b) => {
                      const selected = b.id === activeBarn.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setActiveBarnId(b.id);
                            setBarnMenuOpen(false);
                          }}
                          className={`w-full min-h-11 px-3 py-2.5 rounded-[12px] text-left flex items-center justify-between gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand ${
                            selected
                              ? "bg-[var(--hijau-50)] text-[var(--text-brand)]"
                              : "hover:bg-[var(--bg-page)] text-[var(--text-primary)]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold truncate">
                              {b.name}
                            </p>
                            <p className="text-[12px] text-[var(--text-secondary)] truncate">
                              {b.birdCount.toLocaleString("id-ID")} ekor
                            </p>
                          </div>
                          {selected && (
                            <span className="size-2 rounded-full bg-[var(--status-aman-solid)]" />
                          )}
                        </button>
                      );
                    })}
                    <div className="border-t border-[var(--border-subtle)] my-1" />
                    <Link
                      href="/setup/kandang"
                      onClick={() => setBarnMenuOpen(false)}
                      className="min-h-11 px-3 py-2 rounded-[12px] text-[13px] font-semibold text-[var(--text-brand)] hover:bg-[var(--hijau-50)] inline-flex items-center gap-2 transition-colors duration-200 focus-ring-brand"
                    >
                      <Plus className="size-4" />
                      <span>Tambah kandang</span>
                    </Link>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setRoverSheetOpen(true)}
              className="h-10 px-4 rounded-full bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
            >
              <span className="size-2 rounded-full bg-[#6EE7B7]" />
              <span>Rover</span>
            </button>
          </div>
        </header>
      </div>

      {/* Main Content Container (Focused 1180px max-width with generous breathing room) */}
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 lg:px-8 xl:px-12 pt-5 pb-28 lg:py-9">
        {children}
      </main>

      {/* Mobile Bottom Bar with Fairm Center Rover Action */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[var(--border-subtle)] h-[74px] px-2 flex items-center justify-around"
      >
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 flex-1 min-h-12 rounded-[12px] transition-colors duration-200 focus-ring-brand"
        >
          <House
            className={`size-5 ${
              pathname === "/"
                ? "text-[var(--text-brand)]"
                : "text-[var(--text-secondary)]"
            }`}
          />
          <span
            className={`text-[11px] ${
              pathname === "/"
                ? "font-semibold text-[var(--text-brand)]"
                : "font-medium text-[var(--text-secondary)]"
            }`}
          >
            Beranda
          </span>
        </Link>

        <Link
          href="/temuan"
          aria-current={pathname.startsWith("/temuan") ? "page" : undefined}
          className="relative flex flex-col items-center justify-center gap-1 flex-1 min-h-12 rounded-[12px] transition-colors duration-200 focus-ring-brand"
        >
          <span className="relative">
            <Camera
              className={`size-5 ${
                pathname.startsWith("/temuan")
                  ? "text-[var(--text-brand)]"
                  : "text-[var(--text-secondary)]"
              }`}
            />
            {pendingFindingsCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 px-1.5 py-0.5 rounded-full bg-[var(--status-bahaya-solid)] text-white text-[9px] leading-none font-bold">
                {pendingFindingsCount}
              </span>
            )}
          </span>
          <span
            className={`text-[11px] ${
              pathname.startsWith("/temuan")
                ? "font-semibold text-[var(--text-brand)]"
                : "font-medium text-[var(--text-secondary)]"
            }`}
          >
            Temuan
          </span>
        </Link>

        <button
          type="button"
          aria-label="Buka panel Rover"
          onClick={() => setRoverSheetOpen(true)}
          className="size-13 -mt-4 rounded-[18px] bg-gradient-to-b from-[#4E8A68] to-[#1D4A36] hover:from-[#3F7857] hover:to-[#12301F] active:brightness-95 text-white shadow-[0_8px_18px_-4px_rgba(29,74,54,0.45)] border-2 border-white flex items-center justify-center cursor-pointer transition-all duration-200 focus-ring-brand"
        >
          <Radio className="size-6" />
        </button>

        <Link
          href="/tren"
          aria-current={pathname.startsWith("/tren") ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 flex-1 min-h-12 rounded-[12px] transition-colors duration-200 focus-ring-brand"
        >
          <LineChart
            className={`size-5 ${
              pathname.startsWith("/tren")
                ? "text-[var(--text-brand)]"
                : "text-[var(--text-secondary)]"
            }`}
          />
          <span
            className={`text-[11px] ${
              pathname.startsWith("/tren")
                ? "font-semibold text-[var(--text-brand)]"
                : "font-medium text-[var(--text-secondary)]"
            }`}
          >
            Tren
          </span>
        </Link>

        <Link
          href="/lainnya"
          aria-current={pathname.startsWith("/lainnya") ? "page" : undefined}
          className="flex flex-col items-center justify-center gap-1 flex-1 min-h-12 rounded-[12px] transition-colors duration-200 focus-ring-brand"
        >
          <LayoutGrid
            className={`size-5 ${
              pathname.startsWith("/lainnya")
                ? "text-[var(--text-brand)]"
                : "text-[var(--text-secondary)]"
            }`}
          />
          <span
            className={`text-[11px] ${
              pathname.startsWith("/lainnya")
                ? "font-semibold text-[var(--text-brand)]"
                : "font-medium text-[var(--text-secondary)]"
            }`}
          >
            Lainnya
          </span>
        </Link>
      </nav>

      <RoverControlModal
        open={roverSheetOpen}
        initialTab="control"
        onClose={() => setRoverSheetOpen(false)}
      />
    </div>
  );
}
