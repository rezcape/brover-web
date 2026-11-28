"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Camera,
  CircleCheck,
  Droplets,
  MapPin,
  OctagonAlert,
  Radio,
  RefreshCw,
  ShieldCheck,
  Thermometer,
  TriangleAlert,
  Wind,
} from "lucide-react";
import { Illustration } from "@/components/brand/Illustration";
import { RoverControlModal } from "@/components/domain/RoverControlSheet";
import { Button, StatusBadge } from "@/components/ui/primitives";
import {
  getBarnZoneTelemetry,
  getCycleDayFromDoc,
  type ZoneTelemetry,
  useBroverStore,
} from "@/lib/store";
import type { WeatherForecastPayload } from "@/app/api/weather/route";

/**
 * Calm Sun + Soft Cloud Graphic (Fairm 259:1905 aesthetic)
 */
function SunCloudBadge() {
  return (
    <svg
      viewBox="0 0 96 72"
      fill="none"
      aria-hidden="true"
      className="w-20 h-15 shrink-0 select-none"
    >
      <defs>
        <radialGradient id="warmGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sunFill" x1="22" y1="10" x2="58" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <circle cx="42" cy="32" r="30" fill="url(#warmGlow)" />
      <circle cx="42" cy="32" r="16" fill="url(#sunFill)" />
      <path
        d="M36 56H70C76.627 56 82 50.627 82 44C82 37.892 77.434 32.852 71.519 32.11C69.185 26.75 63.845 23 57.62 23C49.27 23 42.5 29.77 42.5 38.12C42.5 38.55 42.518 38.976 42.553 39.397C37.242 40.312 33.2 44.938 33.2 50.5C33.2 53.54 34.4 56 36 56Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
    </svg>
  );
}

export default function BerandaPage() {
  const { barns, activeBarnId, user, findings } = useBroverStore();
  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [roverModalOpen, setRoverModalOpen] = useState(false);
  const [roverModalTab, setRoverModalTab] = useState<
    "control" | "sync" | "sanitation"
  >("control");
  const [selectedZoneCode, setSelectedZoneCode] = useState<string>("B");
  const [weather, setWeather] = useState<WeatherForecastPayload>({
    source: "offline-cache",
    locationName: activeBarn?.location ?? "Ciampea, Bogor",
    currentTempC: 29,
    peakTempC: 34,
    peakHour: "13.00",
    conditionLabel: "Terik siang nanti",
    days: [],
  });

  useEffect(() => {
    let active = true;
    fetch("/api/weather")
      .then((r) => r.json())
      .then((data: WeatherForecastPayload) => {
        if (active && data?.peakTempC) setWeather(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!activeBarn) return null;

  const cycleDay = getCycleDayFromDoc(activeBarn.docEntryDate);
  const zoneGrid = getBarnZoneTelemetry(activeBarn);
  const flatZones = zoneGrid.flat();
  const activeZone: ZoneTelemetry =
    flatZones.find((z) => z.code === selectedZoneCode) ?? flatZones[0];

  const pendingCount = findings.filter((f) => f.bucket === "perlu-dicek").length;
  const sanitationDone =
    activeBarn.sanitation.brushedLitter &&
    activeBarn.sanitation.sprayedDisinfectant &&
    activeBarn.sanitation.driedBeforeDock;

  const openRover = (tab: "control" | "sync" | "sanitation") => {
    setRoverModalTab(tab);
    setRoverModalOpen(true);
  };

  /* ==========================================================================
   * EMPTY STATE (Clean, Friendly, Zero Clutter)
   * ========================================================================== */
  if (!activeBarn.hasSyncedData) {
    return (
      <div className="max-w-[680px] mx-auto py-6 flex flex-col items-center text-center gap-6">
        <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-8 sm:p-12 elevation-card flex flex-col items-center gap-5 w-full">
          <div className="rounded-[22px] bg-[var(--sekam-100)]/60 p-5">
            <Illustration variant="buku-kosong" className="w-48" />
          </div>
          <div className="flex flex-col gap-2 max-w-[400px]">
            <h1 className="font-display font-bold text-[26px] leading-8 text-[var(--text-primary)]">
              Mulai keliling pagi di {activeBarn.name}
            </h1>
            <p className="text-[15px] leading-6 text-[var(--text-secondary)]">
              Jalankan Rover menyusuri lorong kandang, lalu tarik hasilnya ke HP
              untuk melihat zona mana yang perlu dicek.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Button
              type="button"
              variant="Primary"
              leftIcon={<Radio className="size-[18px]" />}
              onClick={() => openRover("control")}
            >
              Jalankan Rover
            </Button>
            <Button
              type="button"
              variant="Outline"
              leftIcon={<RefreshCw className="size-[18px]" />}
              onClick={() => openRover("sync")}
            >
              Tarik Data
            </Button>
          </div>
        </div>

        <RoverControlModal
          open={roverModalOpen}
          initialTab={roverModalTab}
          onClose={() => setRoverModalOpen(false)}
        />
      </div>
    );
  }

  /* ==========================================================================
   * SIMPLIFIED, CALM, AESTHETIC BERANDA
   * Only 3 clear priorities:
   * 1) Hero Action Status + Weather
   * 2) 3 Clean Tactile Barn Metrics (Suhu, Lembap, Amonia)
   * 3) Visual Barn Zone Map (A-H) + Selected Zone Card
   * ========================================================================== */
  return (
    <div className="flex flex-col gap-7">
      {/* 1. CALM HUMAN GREETING + LOCATION */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1">
        <div className="flex flex-col gap-1">
          <p className="text-[14px] font-medium text-[var(--text-secondary)] flex items-center gap-1.5 flex-wrap">
            <span>Selamat pagi, {user?.name ?? "Pak Hendra"}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin
                className="size-3.5 text-[var(--text-brand)]"
                aria-hidden="true"
              />
              {activeBarn.location}
            </span>
          </p>
          <h1 className="font-display font-extrabold text-[30px] sm:text-[36px] leading-[1.15] tracking-[-0.7px] text-[var(--text-primary)]">
            {activeBarn.name}{" "}
            <span className="font-semibold text-[20px] sm:text-[24px] text-[var(--text-secondary)]">
              · Hari ke-{cycleDay}
            </span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => openRover("sync")}
          className="self-start sm:self-auto h-11 px-4 rounded-full bg-white hover:bg-[var(--hijau-50)] border border-[var(--border-subtle)] shadow-[0_2px_8px_rgba(24,34,29,0.04)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
        >
          <RefreshCw
            className="size-4 text-[var(--text-brand)]"
            aria-hidden="true"
          />
          <span>Diperbarui {activeBarn.lastSyncedAt ?? "07.42"}</span>
        </button>
      </div>

      {/* 2. PRIMARY FOCUS ROW: WHAT NEEDS ATTENTION NOW + TODAY'S WEATHER */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5 items-stretch animate-enter">
        {/* Left: Calm Editorial Priority Card (The #1 thing the farmer needs to know) */}
        <div className="relative overflow-hidden rounded-[var(--radius-2xl)] bg-gradient-to-br from-[#163A2A] via-[#1D4A36] to-[#2B6247] text-white p-6 sm:p-8 elevation-hero flex flex-col justify-between gap-6">
          {/* Soft organic contour decoration */}
          <svg
            viewBox="0 0 320 200"
            fill="none"
            aria-hidden="true"
            className="absolute right-0 bottom-0 w-72 opacity-20 pointer-events-none"
          >
            <circle cx="240" cy="170" r="110" stroke="#DCEADF" strokeWidth="1.5" />
            <circle cx="240" cy="170" r="74" stroke="#DCEADF" strokeWidth="1.5" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-white/14 backdrop-blur-xs text-[12px] font-semibold text-[#EEF5EF]">
              <span className="relative flex size-2.5" aria-hidden="true">
                {pendingCount > 0 && (
                  <span className="absolute inset-0 rounded-full bg-[#FCD34D] animate-pulse-ring" />
                )}
                <span className="relative inline-flex size-2.5 rounded-full bg-[#FCD34D]" />
              </span>
              Prioritas Pagi Ini
            </span>
            <span className="text-[13px] text-white/85 font-medium">
              {activeBarn.birdCount.toLocaleString("id-ID")} ekor
            </span>
          </div>

          <div className="relative z-10 flex flex-col gap-2 max-w-[480px]">
            <h2 className="font-display font-extrabold text-[26px] sm:text-[30px] leading-[1.2] tracking-[-0.4px] text-white">
              {pendingCount > 0
                ? "Cek Zona B terlebih dahulu."
                : "Semua temuan utama sudah dicek."}
            </h2>
            <p className="text-[15px] leading-6 text-[#EEF5EF]">
              {pendingCount > 0
                ? "Ditemukan kotoran berdarah dan suara ngorok di jalur tengah. Pisahkan ayam yang tampak lesu."
                : "Kondisi kandang hari ini sudah ditindaklanjuti. Tetap pantau aliran udara menjelang siang."}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={pendingCount > 0 ? "/temuan?zona=B" : "/temuan"}
              className="h-11 px-5 rounded-full bg-[#F4FAF6] hover:bg-[#DCEADF] text-[#12301F] text-[14px] font-bold inline-flex items-center gap-2 transition-colors duration-200 shadow-xs focus-ring-on-dark"
            >
              <Camera className="size-4" aria-hidden="true" />
              <span>
                {pendingCount > 0
                  ? `Lihat ${pendingCount} Temuan`
                  : "Buka Catatan Temuan"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => openRover("control")}
              className="h-11 px-4 rounded-full bg-white/14 hover:bg-white/22 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-on-dark"
            >
              <Radio className="size-4" aria-hidden="true" />
              <span>Kendali Rover</span>
            </button>
          </div>
        </div>

        {/* Right: Fairm-Inspired Soft Atmospheric Weather Card */}
        <Link
          href="/tren"
          className="group rounded-[var(--radius-2xl)] bg-gradient-to-b from-white to-[#EEF5EF]/75 border border-[var(--border-subtle)] hover:border-[var(--hijau-400)] p-6 sm:p-7 elevation-card flex flex-col justify-between gap-4 transition-colors duration-200 focus-ring-brand"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[var(--text-secondary)]">
              Cuaca Siang Ini
            </span>
            <span className="size-9 rounded-full bg-[var(--bg-page)] group-hover:bg-[var(--bg-brand-subtle)] transition-colors duration-200 flex items-center justify-center text-[var(--text-brand)]">
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center gap-4 my-1">
            <SunCloudBadge />
            <div>
              <p className="font-display font-extrabold text-[38px] leading-10 tracking-[-0.8px] text-[var(--text-primary)]">
                {weather.peakTempC}°C
              </p>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                Terik sekitar pukul {weather.peakHour}
              </p>
            </div>
          </div>

          <div className="rounded-[16px] bg-white/90 border border-[var(--border-subtle)] px-4 py-3 text-[13px] leading-5 text-[var(--text-primary)]">
            <strong>Saran:</strong> Buka tirai & tambah air minum sejuk sebelum
            jam <strong>11.00</strong>.
          </div>
        </Link>
      </section>

      {/* 3. THREE SIMPLE BARN COMFORT CARDS (biobot.farm clean circular-icon style) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-enter-delay-1">
        {[
          {
            label: "Suhu Kandang",
            value: "31,8 °C",
            hint: "Agak panas di Zona B",
            tone: "waspada" as const,
            Icon: Thermometer,
          },
          {
            label: "Kelembapan",
            value: "84 %",
            hint: "Sekam jalur minum lembap",
            tone: "waspada" as const,
            Icon: Droplets,
          },
          {
            label: "Udara / Amonia",
            value: "Naik",
            hint: "Perlu tambah aliran angin",
            tone: "aman" as const,
            Icon: Wind,
          },
        ].map((item) => {
          const ItemIcon = item.Icon;
          const badgeStyle =
            item.tone === "waspada"
              ? "bg-[#FBF0D6] text-[#7A5304]"
              : "bg-[#E1F1E6] text-[#1F5A37]";
          return (
            <Link
              key={item.label}
              href="/tren"
              className="rounded-[var(--radius-xl)] bg-white border border-[var(--border-subtle)] hover:border-[var(--hijau-400)] p-5 elevation-card flex items-center gap-4 transition-colors duration-200 focus-ring-brand"
            >
              <div
                className={`size-13 rounded-full flex items-center justify-center shrink-0 ${badgeStyle}`}
              >
                <ItemIcon className="size-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                  {item.label}
                </p>
                <p className="text-[24px] leading-8 font-bold text-[var(--text-primary)]">
                  {item.value}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)] truncate">
                  {item.hint}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* 4. VISUAL BARN ZONE MAP (Clean, Quiet, Interactive) */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-stretch animate-enter-delay-2">
        {/* Clean Barn Floorplan */}
        <div className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-4 sm:p-7 elevation-card flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="font-display font-bold text-[20px] leading-7 text-[var(--text-primary)]">
                Peta Kandang
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)]">
                Ketuk petak untuk melihat kondisi tiap bagian kandang
              </p>
            </div>

            <span className="px-3 py-1 rounded-full bg-[var(--bg-canvas)] text-[12px] font-medium text-[var(--text-secondary)]">
              Pintu masuk di kiri
            </span>
          </div>

          <div className="rounded-[22px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-2.5 sm:p-4 flex flex-col gap-2 sm:gap-3">
            {zoneGrid.map((row, rIdx) => (
              <div
                key={rIdx}
                className="grid gap-2 sm:gap-3"
                style={{
                  gridTemplateColumns: `repeat(${activeBarn.cols}, minmax(0, 1fr))`,
                }}
              >
                {row.map((zone) => {
                  const selected = activeZone.code === zone.code;
                  const style =
                    zone.status === "Bahaya"
                      ? {
                          bg: "bg-[#F8E1DE] border-[#C2352B] text-[#8A2019]",
                          Icon: OctagonAlert,
                        }
                      : zone.status === "Waspada"
                        ? {
                            bg: "bg-[#FBF0D6] border-[#C98A0B] text-[#7A5304]",
                            Icon: TriangleAlert,
                          }
                        : {
                            bg: "bg-white border-[#DDE3DB] text-[var(--text-primary)] hover:border-[#4E8A68]",
                            Icon: CircleCheck,
                          };
                  const ZIcon = style.Icon;

                  return (
                    <button
                      key={zone.code}
                      type="button"
                      onClick={() => setSelectedZoneCode(zone.code)}
                      className={`min-w-0 overflow-hidden h-[84px] sm:h-[94px] rounded-[18px] border px-2.5 py-2.5 sm:px-3 sm:py-3 flex flex-col justify-between text-left transition-colors duration-200 cursor-pointer focus-ring-brand ${
                        style.bg
                      } ${
                        selected
                          ? "ring-2 ring-[var(--border-brand)] ring-offset-2 ring-offset-[var(--bg-canvas)] shadow-sm"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="font-display font-bold text-[18px] sm:text-[20px] leading-none">
                          {zone.code}
                        </span>
                        <span className="relative inline-flex items-center justify-center shrink-0">
                          {zone.status === "Bahaya" && (
                            <span
                              className="absolute size-4 rounded-full bg-[#C2352B]/45 animate-pulse-ring"
                              aria-hidden="true"
                            />
                          )}
                          <ZIcon
                            className={`relative size-3.5 sm:size-4 ${
                              zone.status === "Aman"
                                ? "text-[var(--status-aman-solid)]"
                                : ""
                            }`}
                          />
                        </span>
                      </div>
                      <span className="block w-full truncate text-[11px] sm:text-[11.5px] leading-tight font-semibold tracking-[-0.015em]">
                        {zone.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Selected Zone Focused Summary Card (Smooth transition when switching zones) */}
        <div
          key={activeZone.code}
          className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-7 elevation-card flex flex-col justify-between gap-5 animate-enter"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                Bagian Terpilih
              </p>
              <h3 className="font-display font-bold text-[24px] leading-8 text-[var(--text-primary)]">
                Zona {activeZone.code}
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {activeZone.laneLabel}
              </p>
            </div>
            <StatusBadge status={activeZone.status} />
          </div>

          <div className="grid grid-cols-3 gap-2.5 rounded-[18px] bg-[var(--bg-canvas)] p-4">
            <div>
              <p className="text-[12px] text-[var(--text-secondary)]">Suhu</p>
              <p className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                {activeZone.tempC.toFixed(1).replace(".", ",")}°
              </p>
            </div>
            <div className="border-l border-[#DDE3DB] pl-3">
              <p className="text-[12px] text-[var(--text-secondary)]">Lembap</p>
              <p className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                {activeZone.humidityPct}%
              </p>
            </div>
            <div className="border-l border-[#DDE3DB] pl-3">
              <p className="text-[12px] text-[var(--text-secondary)]">Suara</p>
              <p className="text-[15px] font-bold text-[var(--text-primary)] mt-1 inline-flex items-center gap-1">
                <AudioLines
                  className="size-4 text-[var(--text-brand)]"
                  aria-hidden="true"
                />
                {activeZone.audioClass.includes("Ngorok") ? "Ngorok" : "Tenang"}
              </p>
            </div>
          </div>

          <p className="text-[14px] leading-6 text-[var(--text-primary)]">
            {activeZone.note}
          </p>

          <div className="flex items-center justify-between gap-3 pt-1">
            <Link href={`/temuan?zona=${activeZone.code}`} className="flex-1">
              <Button type="button" variant="Primary" fullWidth>
                Periksa Zona {activeZone.code}
              </Button>
            </Link>

            {!sanitationDone && (
              <button
                type="button"
                aria-label="Ceklis bersih roda Rover"
                onClick={() => openRover("sanitation")}
                title="Ceklis bersih roda Rover"
                className="size-11 rounded-[12px] bg-[var(--sekam-100)] hover:bg-[var(--sekam-400)]/25 text-[var(--sekam-700)] flex items-center justify-center shrink-0 transition-colors duration-200 cursor-pointer focus-ring-brand"
              >
                <ShieldCheck className="size-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      <RoverControlModal
        open={roverModalOpen}
        initialTab={roverModalTab}
        onClose={() => setRoverModalOpen(false)}
      />
    </div>
  );
}
