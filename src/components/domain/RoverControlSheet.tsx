"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AudioLines,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Lightbulb,
  Radio,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { useBroverStore } from "@/lib/store";

export function RoverControlModal({
  open,
  initialTab = "sync",
  onClose,
}: {
  open: boolean;
  initialTab?: "control" | "sync" | "sanitation";
  onClose: () => void;
}) {
  const {
    barns,
    activeBarnId,
    completeRoverSync,
    toggleSanitationStep,
  } = useBroverStore();

  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [tab, setTab] = useState<"control" | "sync" | "sanitation">(initialTab);
  const [cameraTilt, setCameraTilt] = useState<"45" | "10">("45");
  const [ledOn, setLedOn] = useState(true);
  const [samplingAudio, setSamplingAudio] = useState(false);
  const [syncProgress, setSyncProgress] = useState(12);
  const [syncing, setSyncing] = useState(false);
  const [syncInterrupted, setSyncInterrupted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (initialTab === "sync") {
      setSyncing(true);
      setSyncProgress(4);
      const t1 = window.setTimeout(() => setSyncProgress(9), 450);
      const t2 = window.setTimeout(() => {
        setSyncProgress(12);
        setSyncing(false);
        completeRoverSync();
        setTab("sanitation");
      }, 1000);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTab]);

  useEffect(() => {
    if (!samplingAudio) return;
    const done = window.setTimeout(() => setSamplingAudio(false), 2200);
    return () => window.clearTimeout(done);
  }, [samplingAudio]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !activeBarn) return null;

  const sanitation = activeBarn.sanitation;
  const completedCount = [
    sanitation.brushedLitter,
    sanitation.sprayedDisinfectant,
    sanitation.driedBeforeDock,
  ].filter(Boolean).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panel Rover"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end lg:items-center justify-center bg-[#12301f]/45 backdrop-blur-[3px] p-0 lg:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] bg-white rounded-t-[var(--radius-2xl)] lg:rounded-[var(--radius-2xl)] border border-[var(--border-subtle)] elevation-overlay p-6 flex flex-col gap-5 animate-modal"
      >
        <div className="lg:hidden w-10 h-1.5 rounded-full bg-[var(--bg-strong)] mx-auto -mt-1" />

        {/* Clean Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-full bg-[var(--hijau-900)] text-white flex items-center justify-center shrink-0">
              <Radio className="size-5 text-[#6EE7B7]" />
            </div>
            <div>
              <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                Rover Kandang
              </h2>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Tersambung tanpa internet · Baterai{" "}
                {activeBarn.deviceBattery ?? 84}%
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="size-11 rounded-full hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] transition-colors duration-200 cursor-pointer focus-ring-brand"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* 3 Clean Pills (44px touch target) */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F2F5F1]">
          {(
            [
              { id: "control", label: "Kendali" },
              { id: "sync", label: "Tarik Data" },
              { id: "sanitation", label: `Roda (${completedCount}/3)` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`h-11 rounded-full text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                tab === t.id
                  ? "bg-white text-[var(--text-brand)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "control" && (
          <div className="flex flex-col gap-4">
            <div className="rounded-[22px] bg-[#142F22] text-white p-5 h-[172px] flex flex-col justify-between">
              <div className="flex items-center justify-between text-[12px] text-white/80">
                <span>Kamera Depan · Zona B</span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/12 text-white font-medium">
                  {cameraTilt === "45" ? "Arah Lantai" : "Arah Ayam"}
                </span>
              </div>

              <div className="my-auto flex flex-col items-center gap-2">
                {samplingAudio && (
                  <span
                    className="relative flex size-8 items-center justify-center"
                    aria-hidden="true"
                  >
                    <span className="absolute inset-0 rounded-full bg-[#6EE7B7]/40 animate-pulse-ring" />
                    <AudioLines className="relative size-4 text-[#6EE7B7]" />
                  </span>
                )}
                <p className="text-center text-[13px] text-[#DCEADF]">
                  {samplingAudio
                    ? "Berhenti sejenak · mendengarkan napas ayam (15 detik)…"
                    : "Laju pelan aman agar ayam tetap tenang"}
                </p>
              </div>

              <div className="flex items-center justify-between text-[11px] text-white/65">
                <span>Rem otomatis aktif</span>
                <span>Jarak depan aman</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCameraTilt((c) => (c === "45" ? "10" : "45"))}
                className="h-11 px-3.5 rounded-[14px] bg-[#F5F7F4] hover:bg-[#EAEFE8] flex items-center justify-between text-[13px] font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <span>Arah Kamera</span>
                <span className="text-[var(--text-brand)] inline-flex items-center gap-1">
                  {cameraTilt === "45" ? (
                    <>
                      Lantai <ChevronDown className="size-4" />
                    </>
                  ) : (
                    <>
                      Ayam <ChevronUp className="size-4" />
                    </>
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLedOn((l) => !l)}
                className={`h-11 px-3.5 rounded-[14px] flex items-center justify-between text-[13px] font-semibold cursor-pointer ${
                  ledOn
                    ? "bg-[var(--sekam-100)] text-[var(--sekam-700)]"
                    : "bg-[#F5F7F4] text-[var(--text-secondary)]"
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Lightbulb className="size-4" /> Lampu
                </span>
                <span>{ledOn ? "Nyala" : "Mati"}</span>
              </button>
            </div>

            <Button
              type="button"
              variant="Primary"
              fullWidth
              loading={samplingAudio}
              loadingLabel="Mendengarkan napas ayam…"
              leftIcon={<AudioLines className="size-[18px]" />}
              onClick={() => setSamplingAudio(true)}
            >
              Cek Suara Napas (15 Detik)
            </Button>
          </div>
        )}

        {tab === "sync" && (
          <div className="flex flex-col gap-4">
            {syncInterrupted ? (
              <div className="rounded-[18px] bg-[#FDF3F2] border border-[#F2C6C2] p-4 flex flex-col gap-3">
                <p className="text-[15px] font-bold text-[#8A2019]">
                  Koneksi Rover terputus di titik 7 dari 12
                </p>
                <p className="text-[13px] leading-5 text-[var(--text-primary)]">
                  Data titik 1–7 sudah aman di HP. Dekatkan HP ke Rover lalu
                  ketuk <strong>Lanjutkan</strong> — titik yang sudah masuk
                  tidak diulang.
                </p>
                <div className="h-2.5 w-full rounded-full bg-[#F2C6C2]/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#C98A0B]"
                    style={{ width: "58%" }}
                  />
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="Outline"
                    size="Small"
                    onClick={() => setSyncInterrupted(false)}
                  >
                    Coba nanti
                  </Button>
                  <Button
                    type="button"
                    variant="Primary"
                    size="Small"
                    onClick={() => {
                      setSyncInterrupted(false);
                      setSyncProgress(12);
                      completeRoverSync();
                      setTab("sanitation");
                    }}
                  >
                    Lanjutkan (8–12)
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-[18px] bg-[#F5F7F4] p-4 flex flex-col gap-3">
                  <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {syncing
                      ? "Menyalin hasil keliling ke HP…"
                      : "Semua rekaman sudah masuk ke HP"}
                  </p>
                  <div className="h-2.5 w-full rounded-full bg-[#DDE3DB] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--bg-brand)] transition-all duration-300"
                      style={{
                        width: `${Math.round((syncProgress / 12) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
                    <span>
                      {syncProgress} dari 12 titik · berjalan tanpa internet
                    </span>
                    <button
                      type="button"
                      onClick={() => setSyncInterrupted(true)}
                      className="min-h-11 px-3 rounded-full text-[12px] font-semibold text-[var(--text-brand)] hover:bg-[var(--hijau-50)] hover:underline transition-colors duration-200 cursor-pointer focus-ring-brand"
                    >
                      Coba simulasi putus
                    </button>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="Primary"
                  fullWidth
                  onClick={() => {
                    completeRoverSync();
                    setTab("sanitation");
                  }}
                >
                  Lanjut ke bersih roda
                </Button>
              </>
            )}
          </div>
        )}

        {tab === "sanitation" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--status-aman-fg)]">
                <CircleCheck className="size-4" /> Data keliling tersimpan
              </span>
              <Badge variant={completedCount === 3 ? "Default" : "Sekam"}>
                {completedCount}/3 selesai
              </Badge>
            </div>

            <div className="rounded-[18px] bg-[#F5F7F4] p-4 flex flex-col gap-2.5">
              <p className="text-[14px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--text-brand)]" />
                Bersihkan roda sebelum disimpan
              </p>

              {(
                [
                  { key: "brushedLitter", label: "Sikat sisa sekam di roda" },
                  { key: "sprayedDisinfectant", label: "Semprot cairan disinfektan" },
                  { key: "driedBeforeDock", label: "Keringkan sebelum masuk dock" },
                ] as const
              ).map((item) => {
                const checked = sanitation[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleSanitationStep(item.key)}
                    className="h-11 px-3.5 rounded-[12px] bg-white border border-[#E3E8E1] text-left flex items-center gap-3 cursor-pointer"
                  >
                    <span
                      className={`size-5 rounded-[6px] flex items-center justify-center shrink-0 border ${
                        checked
                          ? "bg-[var(--bg-brand)] border-[var(--bg-brand)] text-white"
                          : "border-[var(--border-strong)]"
                      }`}
                    >
                      {checked && <Check className="size-3.5" />}
                    </span>
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <Link href="/temuan" onClick={onClose}>
              <Button
                type="button"
                variant="Primary"
                fullWidth
                leftIcon={<Camera className="size-[18px]" />}
              >
                Lihat 2 Temuan
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
