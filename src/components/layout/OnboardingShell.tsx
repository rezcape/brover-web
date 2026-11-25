import React from "react";
import Link from "next/link";
import { ShieldCheck, Volume2, WifiOff } from "lucide-react";
import { LogoHorizontal } from "@/components/brand/Logo";
import { Illustration, OrganicContourArt } from "@/components/brand/Illustration";

export function AuthSplitLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--bg-page)]">
      {/* Desktop Left Artisanal Farm Panel (Greener Pastures warmth + GSM Hijau 900 & Sekam) */}
      <aside className="hidden lg:flex lg:w-[48%] xl:w-[640px] lg:shrink-0 relative overflow-hidden bg-[var(--hijau-900)] text-[var(--text-on-brand)] flex-col justify-between p-12 xl:p-16">
        <OrganicContourArt
          tone="dark"
          className="absolute inset-x-0 bottom-0 w-full opacity-60"
        />

        {/* Top Reversed Brand Mark */}
        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="focus-ring-brand rounded-[var(--radius-sm)]">
            <LogoHorizontal reversed size="md" />
          </Link>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[12px] font-medium text-[var(--hijau-100)]">
            Pendamping Kandang Rakyat
          </span>
        </div>

        {/* Center Handcrafted Silkscreen Illustration Card */}
        <div className="relative z-10 my-auto py-8 flex flex-col gap-7">
          <div className="rounded-[20px] bg-[var(--sekam-100)] border border-[var(--sekam-400)]/40 p-6 flex flex-col items-center">
            <Illustration variant="kandang" className="max-w-[290px]" />
            <p className="text-[12px] font-medium text-[var(--sekam-700)] mt-1">
              Kandang terjaga sejak hari ke-5 · deteksi dini tanpa mengganggu ternak
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="font-display font-extrabold text-[36px] xl:text-[42px] leading-[1.14] tracking-[-0.8px] text-white">
              Kandang sehat,
              <br />
              panen tenang.
            </h2>
            <p className="text-[16px] leading-6 text-[var(--hijau-100)]/90 max-w-[440px]">
              Mendengar gejala ngorok lebih awal, memeriksa kondisi sekam per
              zona, dan menyiapkan bukti rapi untuk dokter hewan—langsung dari
              tangan peternak sendiri.
            </p>
          </div>
        </div>

        {/* Bottom Artisanal Trust Stamps (Greener Pastures ethos, BROVER facts) */}
        <div className="relative z-10 grid grid-cols-3 gap-3 pt-6 border-t border-white/15">
          <div className="flex items-start gap-2.5">
            <WifiOff className="size-4 text-[var(--accent-sekam)] shrink-0 mt-0.5" />
            <div>
              <p className="text-[12px] font-semibold text-white">
                100% Luring
              </p>
              <p className="text-[11px] leading-4 text-[var(--hijau-200)]">
                Jalan tanpa sinyal internet
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Volume2 className="size-4 text-[var(--accent-sekam)] shrink-0 mt-0.5" />
            <div>
              <p className="text-[12px] font-semibold text-white">
                Audio + Visual
              </p>
              <p className="text-[11px] leading-4 text-[var(--hijau-200)]">
                Sampel sunyi 5 detik
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="size-4 text-[var(--accent-sekam)] shrink-0 mt-0.5" />
            <div>
              <p className="text-[12px] font-semibold text-white">
                Biosekuriti
              </p>
              <p className="text-[11px] leading-4 text-[var(--hijau-200)]">
                1 alat khusus 1 kandang
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Right / Mobile Form Area */}
      <main className="flex-1 flex flex-col justify-between lg:justify-center lg:items-center px-4 py-6 lg:p-12">
        <div className="w-full max-w-[390px] lg:max-w-[410px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}

export function SetupShell({
  title,
  onBackHref,
  footerMobile,
  children,
}: {
  title: string;
  onBackHref: string;
  footerMobile: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-page)]">
      {/* Desktop Top Header (GA3–GA5: 72px bar, 80px margin) */}
      <header className="hidden lg:flex h-[72px] items-center justify-between px-20 bg-[var(--bg-surface)] border-b border-[var(--border-default)]">
        <Link href="/" className="focus-ring-brand rounded-[var(--radius-sm)]">
          <LogoHorizontal size="sm" />
        </Link>
        <span className="text-[13px] font-medium text-[var(--text-secondary)]">
          Persiapan Kandang Baru
        </span>
      </header>

      {/* Main Content Card */}
      <main className="flex-1 w-full px-4 pt-4 pb-28 lg:py-12 lg:px-6 flex flex-col items-center">
        <div className="w-full max-w-[390px] lg:max-w-[640px] lg:bg-[var(--bg-surface)] lg:border lg:border-[var(--border-default)] lg:rounded-[20px] lg:p-10 flex flex-col gap-5 elevation-raised">
          {/* Mobile Back Bar */}
          <div className="flex lg:hidden items-center gap-1 h-12 -ml-2">
            <Link
              href={onBackHref}
              aria-label="Kembali"
              className="size-11 rounded-[var(--radius-md)] inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] focus-ring-brand"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-[22px]"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Link>
            <h1 className="font-display font-bold text-[20px] leading-7 text-[var(--text-primary)]">
              {title}
            </h1>
          </div>

          {/* Desktop Heading */}
          <h1 className="hidden lg:block font-display font-bold text-[26px] leading-8 tracking-[-0.2px] text-[var(--text-primary)]">
            {title}
          </h1>

          {children}
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar (A3–A5) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 bg-[var(--bg-page)]/95 backdrop-blur border-t border-[var(--border-default)] px-4 py-4">
        <div className="max-w-[390px] mx-auto">{footerMobile}</div>
      </div>
    </div>
  );
}
