"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { BatteryMedium, Check, LoaderCircle, Search } from "lucide-react";
import { Illustration } from "@/components/brand/Illustration";
import { SetupShell } from "@/components/layout/OnboardingShell";
import { Badge, Button, StepProgress } from "@/components/ui/primitives";
import { useBroverStore } from "@/lib/store";

const DISCOVERED_DEVICE = {
  id: "BROVER-7F2A",
  battery: 84,
};

export default function SetupAlatPage() {
  const router = useRouter();
  const { finalizeSetupBarn } = useBroverStore();

  const [scanning, setScanning] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<string | null>(
    DISCOVERED_DEVICE.id
  );

  const handleScan = () => {
    setScanning(true);
    window.setTimeout(() => {
      setScanning(false);
      setSelectedDevice(DISCOVERED_DEVICE.id);
    }, 800);
  };

  const handleSkip = () => {
    finalizeSetupBarn(null);
    router.push("/");
  };

  const handleConnect = () => {
    finalizeSetupBarn(DISCOVERED_DEVICE);
    router.push("/");
  };

  return (
    <SetupShell
      title="Hubungkan alat"
      onBackHref="/setup/zona"
      footerMobile={
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="Outline" fullWidth onClick={handleSkip}>
            Lewati
          </Button>
          {selectedDevice ? (
            <Button
              type="button"
              variant="Primary"
              fullWidth
              onClick={handleConnect}
            >
              Selesai
            </Button>
          ) : (
            <Button
              type="button"
              variant="Primary"
              fullWidth
              loading={scanning}
              leftIcon={<Search className="size-[18px]" />}
              onClick={handleScan}
            >
              Cari alat
            </Button>
          )}
        </div>
      }
    >
      <StepProgress step={3} total={3} caption="Langkah 3 dari 3 · Alat BROVER" />

      {/* Illustration + 3 Steps (Stacked on Mobile A5, Side-by-side on Desktop GA5) */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5 items-center pt-1">
        <div className="h-[180px] lg:h-[200px] rounded-[var(--radius-md)] bg-[var(--bg-page)] border border-[var(--border-default)] flex items-center justify-center p-4">
          <Illustration variant="rover" className="max-w-[210px]" />
        </div>

        <ol className="flex flex-col gap-3">
          {[
            "Nyalakan alat BROVER",
            "Dekatkan alat ke HP atau laptop",
            "Tekan Cari alat, lalu pilih alatmu",
          ].map((stepText, idx) => (
            <li key={stepText} className="flex items-center gap-3">
              <span className="size-7 rounded-full bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] text-[14px] font-bold inline-flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="text-[16px] leading-6 text-[var(--text-primary)]">
                {stepText}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* Nearby Rover Discovery Card (A5 / GA5) */}
      <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] lg:bg-[var(--bg-page)] border border-[var(--border-default)] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] leading-5 text-[var(--text-secondary)]">
            <LoaderCircle
              className={`size-5 text-[var(--text-brand)] ${
                scanning ? "animate-spin" : ""
              }`}
            />
            <span>
              {scanning
                ? "Mencari alat di sekitar…"
                : "1 alat BROVER ditemukan di sekitar"}
            </span>
          </div>
          <button
            type="button"
            onClick={handleScan}
            className="min-h-11 px-3 rounded-full text-[12px] leading-4 font-semibold text-[var(--text-brand)] hover:bg-[var(--hijau-50)] hover:underline transition-colors duration-200 cursor-pointer focus-ring-brand"
          >
            Pindai ulang
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            setSelectedDevice((prev) =>
              prev === DISCOVERED_DEVICE.id ? null : DISCOVERED_DEVICE.id
            )
          }
          className={`w-full rounded-[var(--radius-md)] p-3.5 flex items-center justify-between gap-3 text-left transition-colors duration-200 cursor-pointer focus-ring-brand ${
            selectedDevice === DISCOVERED_DEVICE.id
              ? "bg-[var(--bg-surface)] border-2 border-[var(--border-brand)] elevation-raised"
              : "bg-[var(--bg-surface)] border border-[var(--border-default)] hover:border-[var(--border-strong)]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-11 rounded-[var(--radius-sm)] bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] flex items-center justify-center shrink-0">
              <BatteryMedium className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[16px] leading-6 font-semibold text-[var(--text-primary)] truncate">
                Rover Kandang Utama
              </p>
              <p className="text-[12px] leading-4 font-medium text-[var(--text-secondary)]">
                Baterai {DISCOVERED_DEVICE.battery}% · siap dipakai (1 unit khusus 1 kandang)
              </p>
            </div>
          </div>

          {selectedDevice === DISCOVERED_DEVICE.id ? (
            <Badge variant="Default">
              <Check className="size-3.5 mr-1" /> Dipilih
            </Badge>
          ) : (
            <Badge variant="Secondary">Pilih</Badge>
          )}
        </button>
      </div>

      {/* Desktop Footer Actions (GA5) */}
      <div className="hidden lg:flex items-center justify-end gap-3 pt-2">
        <Button type="button" variant="Outline" onClick={handleSkip}>
          Lewati
        </Button>
        {selectedDevice ? (
          <Button type="button" variant="Primary" onClick={handleConnect}>
            Hubungkan & selesai
          </Button>
        ) : (
          <Button
            type="button"
            variant="Primary"
            loading={scanning}
            leftIcon={<Search className="size-[18px]" />}
            onClick={handleScan}
          >
            Cari alat
          </Button>
        )}
      </div>
    </SetupShell>
  );
}
