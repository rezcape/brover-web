"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Lightbulb,
  Power,
  Radio,
  ShieldCheck,
  Thermometer,
  Wind,
} from "lucide-react";
import { LiveFpvConsole } from "@/components/domain/LiveFpvConsole";
import { Badge } from "@/components/ui/primitives";
import {
  getCycleDayFromDoc,
  type SensorKey,
  useBroverStore,
} from "@/lib/store";

const INSPEKSI_SENSORS: {
  key: SensorKey;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "fecalCamera", label: "Kamera RGB 45°", Icon: Camera },
  { key: "tempHumidity", label: "Suhu & Lembap", Icon: Thermometer },
  { key: "ammoniaGas", label: "Gas Amonia", Icon: Wind },
  { key: "floodLed", label: "LED 5000K", Icon: Lightbulb },
];

function InspeksiConsoleWithParams() {
  const searchParams = useSearchParams();
  const zonaParam = searchParams.get("zona") ?? undefined;
  return <LiveFpvConsole initialZone={zonaParam} />;
}

export default function InspeksiPage() {
  const {
    barns,
    activeBarnId,
    findings,
    sensors,
    toggleSensor,
    setAllSensors,
  } = useBroverStore();
  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const cycleDay = activeBarn ? getCycleDayFromDoc(activeBarn.docEntryDate) : 18;
  const pendingCount = activeBarn
    ? findings.filter(
        (f) => f.barnId === activeBarn.id && f.bucket === "perlu-dicek"
      ).length
    : 0;
  const activeSensorCount = Object.values(sensors).filter(Boolean).length;
  const allSensorsOn = activeSensorCount === INSPEKSI_SENSORS.length;

  return (
    <div className="flex flex-col gap-5">
      {/* Compact Field Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="Default">
              {activeBarn ? activeBarn.name : "Kandang A"}
            </Badge>
            <Badge variant="Secondary">Hari ke-{cycleDay}</Badge>
            {activeBarn && (
              <Badge variant="Sekam">
                {activeBarn.strain} · {activeBarn.houseType}
              </Badge>
            )}
          </div>
          <h1 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-tight tracking-[-0.6px] text-[var(--text-primary)] mt-1">
            Konsol Video Feses RGB &amp; AI
          </h1>
          <p className="text-[14px] leading-5 text-[var(--text-secondary)] max-w-[680px]">
            Deteksi feses berbasis kamera RGB 45° lantai dengan penanda waktu
            video, verifikasi 5 frame LED 5000K, dan kendali pelan &lt;= 0,10
            m/dtk.
          </p>
        </div>

        <Link
          href="/temuan"
          className="min-h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-default)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center justify-center gap-2 transition-colors focus-ring-brand shrink-0 self-start sm:self-auto"
        >
          <Camera
            className="size-4 text-[var(--text-brand)]"
            aria-hidden="true"
          />
          <span>
            Daftar Temuan{pendingCount > 0 ? ` (${pendingCount})` : ""}
          </span>
          <ArrowRight
            className="size-4 text-[var(--text-secondary)]"
            aria-hidden="true"
          />
        </Link>
      </div>

      {/* Quick Remote Sensor ON/OFF Bar */}
      <div className="rounded-[20px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--hijau-900)] text-[#6EE7B7] text-[12px] font-bold">
            <Radio className="size-3.5" aria-hidden="true" />
            <span>Status Sensor ({activeSensorCount}/4 Nyala)</span>
          </span>
          <button
            type="button"
            onClick={() => setAllSensors(!allSensorsOn)}
            className="min-h-9 px-3 rounded-full bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[12px] font-semibold text-[var(--text-brand)] inline-flex items-center gap-1.5 cursor-pointer focus-ring-brand"
          >
            <Power className="size-3.5" aria-hidden="true" />
            <span>{allSensorsOn ? "Matikan Semua" : "Nyalakan Semua"}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {INSPEKSI_SENSORS.map(({ key, label, Icon }) => {
            const isOn = sensors[key];
            return (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={isOn}
                onClick={() => toggleSensor(key)}
                className={`min-h-10 px-3.5 rounded-full border text-[12px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand ${
                  isOn
                    ? "bg-[var(--status-aman-bg)] border-[var(--status-aman-solid)]/35 text-[var(--status-aman-fg)]"
                    : "bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{label}:</span>
                <span className="font-bold">{isOn ? "Nyala" : "Mati"}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3-Mode RGB Feces Video AI Console */}
      <Suspense
        fallback={
          <div className="rounded-[24px] bg-[#0E1712] border border-[#24372D] p-6 text-[13px] text-[#B9CEBF]">
            Memuat konsol video feses RGB...
          </div>
        }
      >
        <InspeksiConsoleWithParams />
      </Suspense>

      {/* Scientific & Biosecurity Guardrail Footer Note */}
      <div className="rounded-[18px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] leading-5 text-[var(--text-secondary)]">
        <p className="inline-flex items-start sm:items-center gap-2">
          <ShieldCheck
            className="size-4 text-[var(--text-brand)] shrink-0 mt-0.5 sm:mt-0"
            aria-hidden="true"
          />
          <span>
            Alat skrining awal feses berbasis kamera RGB (bukan diagnosis medis
            dan tanpa rekomendasi dosis antibiotik). Keputusan pengobatan tetap
            bersama dokter hewan.
          </span>
        </p>
        <span className="font-semibold text-[var(--text-primary)] shrink-0">
          Dead-Man&apos;s Switch 500 ms · Auto-Stop &lt; 15 cm
        </span>
      </div>
    </div>
  );
}
