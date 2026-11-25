"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { SetupShell } from "@/components/layout/OnboardingShell";
import { Badge, Button, StepProgress } from "@/components/ui/primitives";
import { generateZoneLabels, useBroverStore } from "@/lib/store";

function StepperRow({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 h-11">
      <span className="text-[16px] leading-6 font-semibold text-[var(--text-primary)]">
        {label}
      </span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Kurangi ${label}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="size-11 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center text-[var(--text-primary)] disabled:opacity-40 cursor-pointer focus-ring-brand"
        >
          <Minus className="size-5" />
        </button>
        <span className="w-6 text-center text-[16px] leading-6 font-bold text-[var(--text-primary)]">
          {value}
        </span>
        <button
          type="button"
          aria-label={`Tambah ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="size-11 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center text-[var(--text-primary)] disabled:opacity-40 cursor-pointer focus-ring-brand"
        >
          <Plus className="size-5" />
        </button>
      </div>
    </div>
  );
}

export default function SetupZonaPage() {
  const router = useRouter();
  const { draftBarn, updateDraftBarn } = useBroverStore();

  const zoneGrid = generateZoneLabels(draftBarn.rows, draftBarn.cols);

  return (
    <SetupShell
      title="Atur zona"
      onBackHref="/setup/kandang"
      footerMobile={
        <Button
          type="button"
          variant="Primary"
          fullWidth
          onClick={() => router.push("/setup/alat")}
        >
          Lanjut
        </Button>
      }
    >
      <StepProgress step={2} total={3} caption="Langkah 2 dari 3 · Zona kandang" />

      <p className="text-[14px] leading-5 text-[var(--text-secondary)]">
        Bagi kandang jadi beberapa zona supaya temuan mudah dicari. Zona dihitung
        dari pintu masuk.
      </p>

      {/* Zone Configuration Card (A4 / GA4) */}
      <div className="bg-[var(--bg-surface)] lg:bg-[var(--bg-page)] border border-[var(--border-default)] rounded-[var(--radius-md)] p-4 flex flex-col gap-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-6">
          <StepperRow
            label="Baris"
            value={draftBarn.rows}
            min={1}
            max={4}
            onChange={(rows) => updateDraftBarn({ rows })}
          />
          <StepperRow
            label="Kolom"
            value={draftBarn.cols}
            min={1}
            max={6}
            onChange={(cols) => updateDraftBarn({ cols })}
          />
        </div>

        {/* Dynamic Zone Grid Preview */}
        <div className="flex flex-col gap-2 pt-1">
          {zoneGrid.map((row, rIdx) => (
            <div
              key={rIdx}
              className="grid gap-2"
              style={{
                gridTemplateColumns: `repeat(${draftBarn.cols}, minmax(0, 1fr))`,
              }}
            >
              {row.map((zoneCode) => (
                <div
                  key={zoneCode}
                  className="h-14 lg:h-[72px] rounded-[var(--radius-sm)] bg-[var(--bg-brand-subtle)] border border-[var(--border-brand)] flex items-center justify-center font-display font-bold text-[18px] text-[var(--text-brand)]"
                >
                  {zoneCode}
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="flex justify-center pt-1">
          <Badge variant="Sekam">Pintu masuk</Badge>
        </div>
      </div>

      <p className="text-[12px] leading-4 font-medium text-[var(--text-secondary)]">
        Bisa diubah kapan saja dari menu Lainnya → Ubah kandang.
      </p>

      {/* Desktop Footer Buttons (GA4) */}
      <div className="hidden lg:flex items-center justify-end gap-3 pt-2">
        <Link href="/setup/kandang">
          <Button type="button" variant="Outline">
            Kembali
          </Button>
        </Link>
        <Button
          type="button"
          variant="Primary"
          onClick={() => router.push("/setup/alat")}
        >
          Lanjut
        </Button>
      </div>
    </SetupShell>
  );
}
