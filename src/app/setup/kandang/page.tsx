"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
import { SetupShell } from "@/components/layout/OnboardingShell";
import {
  Badge,
  Button,
  InputField,
  StepProgress,
} from "@/components/ui/primitives";
import { getCycleDayFromDoc, useBroverStore } from "@/lib/store";

export default function SetupKandangPage() {
  const router = useRouter();
  const { draftBarn, updateDraftBarn } = useBroverStore();

  const [errors, setErrors] = useState<{
    name?: string;
    location?: string;
    birdCount?: string;
  }>({});

  const cycleDay = getCycleDayFromDoc(draftBarn.docEntryDate);

  const handleNext = (e?: React.FormEvent) => {
    e?.preventDefault();
    const nextErrors: {
      name?: string;
      location?: string;
      birdCount?: string;
    } = {};

    if (!draftBarn.name.trim()) {
      nextErrors.name = "Isi nama kandang terlebih dahulu.";
    }
    if (!draftBarn.location.trim()) {
      nextErrors.location = "Isi desa atau kecamatan lokasi kandang.";
    }
    if (!draftBarn.birdCount || draftBarn.birdCount < 1) {
      nextErrors.birdCount = "Masukkan jumlah ayam.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    router.push("/setup/zona");
  };

  return (
    <SetupShell
      title="Tambah kandang"
      onBackHref="/masuk"
      footerMobile={
        <Button
          type="button"
          variant="Primary"
          fullWidth
          onClick={() => handleNext()}
        >
          Lanjut
        </Button>
      }
    >
      <StepProgress step={1} total={3} caption="Langkah 1 dari 3 · Data dasar" />

      <form
        onSubmit={handleNext}
        className="flex flex-col gap-4 pt-1"
        noValidate
      >
        <InputField
          label="Nama kandang"
          placeholder="Contoh: Kandang A"
          value={draftBarn.name}
          onChange={(e) => updateDraftBarn({ name: e.target.value })}
          errorText={errors.name}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <InputField
            label="Lokasi"
            placeholder="Contoh: Ciampea, Bogor"
            helperText="Untuk info cuaca siang hari."
            rightIcon={<MapPin className="size-5" />}
            value={draftBarn.location}
            onChange={(e) => updateDraftBarn({ location: e.target.value })}
            errorText={errors.location}
          />

          <InputField
            label="Jumlah ayam (ekor)"
            type="number"
            min={1}
            inputMode="numeric"
            placeholder="Contoh: 5000"
            value={draftBarn.birdCount ? String(draftBarn.birdCount) : ""}
            onChange={(e) =>
              updateDraftBarn({
                birdCount: Number.parseInt(e.target.value || "0", 10) || 0,
              })
            }
            errorText={errors.birdCount}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="doc-date"
              className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]"
            >
              Tanggal ayam masuk (DOC)
            </label>
            <Badge variant="Sekam">Hari ke-{cycleDay}</Badge>
          </div>
          <input
            id="doc-date"
            type="date"
            value={draftBarn.docEntryDate}
            onChange={(e) => updateDraftBarn({ docEntryDate: e.target.value })}
            className="w-full h-12 px-3 rounded-[var(--radius-sm)] bg-white border border-[var(--border-input)] focus:border-2 focus:border-[var(--ring)] focus:outline-none text-[16px] text-[var(--text-primary)]"
          />
          <p className="text-[12px] text-[var(--text-secondary)]">
            Batas suhu nyaman disesuaikan otomatis mengikuti umur ayam.
          </p>
        </div>

        <div className="hidden lg:flex justify-end pt-2">
          <Button type="submit" variant="Primary">
            Lanjut
          </Button>
        </div>
      </form>
    </SetupShell>
  );
}
