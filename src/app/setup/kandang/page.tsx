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
import {
  type BroilerStrain,
  type HouseType,
  getCycleDayFromDoc,
  getStrainStandardByAge,
  useBroverStore,
} from "@/lib/store";

const STRAIN_OPTIONS: BroilerStrain[] = ["Cobb 500", "Ross 308"];
const HOUSE_TYPE_OPTIONS: HouseType[] = ["Closed house", "Open house"];

export default function SetupKandangPage() {
  const router = useRouter();
  const { draftBarn, updateDraftBarn } = useBroverStore();

  const [errors, setErrors] = useState<{
    name?: string;
    location?: string;
    birdCount?: string;
  }>({});

  const cycleDay = getCycleDayFromDoc(draftBarn.docEntryDate);
  const ageStandard = getStrainStandardByAge(cycleDay, draftBarn.strain);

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

        {/* Bibit Ayam (Strain) & Tipe Kandang Segmented Selectors (44px touch targets) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]">
              Bibit ayam (Strain)
            </span>
            <div
              role="group"
              aria-label="Pilih bibit ayam strain"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
            >
              {STRAIN_OPTIONS.map((strain) => {
                const active = draftBarn.strain === strain;
                return (
                  <button
                    key={strain}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateDraftBarn({ strain })}
                    className={`min-h-11 px-3 rounded-[9px] text-[14px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                      active
                        ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {strain}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]">
              Tipe kandang
            </span>
            <div
              role="group"
              aria-label="Pilih tipe kandang"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
            >
              {HOUSE_TYPE_OPTIONS.map((houseType) => {
                const active = draftBarn.houseType === houseType;
                return (
                  <button
                    key={houseType}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateDraftBarn({ houseType })}
                    className={`min-h-11 px-3 rounded-[9px] text-[14px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                      active
                        ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)] shadow-xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {houseType}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-[12px] leading-5 text-[var(--text-secondary)] -mt-1">
          Standar suhu umur, fase pakan, dan target bobot ayam disesuaikan
          otomatis mengikuti bibit (strain) yang dipilih.
        </p>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label
              htmlFor="doc-date"
              className="text-[14px] leading-5 font-semibold text-[var(--text-primary)]"
            >
              Tanggal ayam masuk (DOC)
            </label>
            <Badge variant="Sekam">
              Hari ke-{cycleDay} · {draftBarn.strain}
            </Badge>
          </div>
          <input
            id="doc-date"
            type="date"
            value={draftBarn.docEntryDate}
            onChange={(e) => updateDraftBarn({ docEntryDate: e.target.value })}
            className="w-full h-12 px-3 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-input)] focus:border-2 focus:border-[var(--ring)] focus:outline-none text-[16px] text-[var(--text-primary)]"
          />
          <p className="text-[12px] text-[var(--text-secondary)]">
            Patokan {draftBarn.strain} hari ke-{cycleDay}: suhu{" "}
            {ageStandard.minTempC.toFixed(1).replace(".", ",")} sampai{" "}
            {ageStandard.maxTempC.toFixed(1).replace(".", ",")} °C · pakan{" "}
            {ageStandard.feedType} · target bobot {ageStandard.targetWeightG} g.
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
