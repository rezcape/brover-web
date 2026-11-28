"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  CircleCheck,
  Droplets,
  Lightbulb,
  MapPin,
  OctagonAlert,
  Pause,
  Play,
  Power,
  Radio,
  RefreshCw,
  Scale,
  ScanEye,
  ShieldCheck,
  Thermometer,
  TriangleAlert,
  Video,
  Wheat,
  Wind,
} from "lucide-react";
import { Illustration } from "@/components/brand/Illustration";
import { RoverControlModal } from "@/components/domain/RoverControlSheet";
import {
  Badge,
  Button,
  StatusBadge,
  type RiskStatus,
} from "@/components/ui/primitives";
import { computeBarnSummary, getDemoClipForZone } from "@/lib/brover-ai";
import {
  getBarnZoneTelemetry,
  getCycleDayFromDoc,
  getStrainStandardByAge,
  type SensorKey,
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
        <linearGradient
          id="sunFill"
          x1="22"
          y1="10"
          x2="58"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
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

/**
 * Compact, calm looping RGB barn floor video preview inside the Selected Zone card.
 * Honors prefers-reduced-motion and provides a direct link to /inspeksi?zona=...
 */
function ZoneVideoPreview({ zone }: { zone: ZoneTelemetry }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const demoClip = getDemoClipForZone(zone.code);

  useEffect(() => {
    const mq =
      typeof window !== "undefined"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const prefersReduced = Boolean(mq?.matches);
    setReducedMotion(prefersReduced);

    const video = videoRef.current;
    if (!video) return;

    if (prefersReduced) {
      video.pause();
      setIsPlaying(false);
    } else {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [zone.demoVideoSrc]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const statusDotColor =
    zone.status === "Bahaya"
      ? "bg-[#F87171]"
      : zone.status === "Waspada"
        ? "bg-[#FBBF24]"
        : "bg-[#34D399]";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative aspect-video w-full overflow-hidden rounded-[16px] bg-[#0E1712] border border-[var(--border-subtle)] select-none">
        <video
          ref={videoRef}
          src={zone.demoVideoSrc}
          poster={demoClip.posterSrc}
          autoPlay={!reducedMotion}
          muted
          loop
          playsInline
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          aria-label={`Pratinjau video RGB feses Zona ${zone.code}`}
          className="w-full h-full object-cover block"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#0E1712]/80 via-[#0E1712]/35 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0E1712]/85 via-[#0E1712]/40 to-transparent"
        />

        <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E1712]/82 border border-white/15 backdrop-blur-xs text-[11px] font-semibold text-[#EEF5EF] truncate">
            <Video
              className="size-3.5 text-[#6EE7B7] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Video RGB · Zona {zone.code}</span>
          </span>

          <Link
            href={`/inspeksi?zona=${zone.code}`}
            className="min-h-11 sm:min-h-9 px-3 rounded-full bg-[#F4FAF6]/95 hover:bg-[#DCEADF] text-[#12301F] text-[12px] font-bold inline-flex items-center gap-1 shadow-xs transition-colors duration-200 shrink-0 focus-ring-on-dark"
          >
            <span>Buka di Live</span>
            <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E1712]/82 border border-white/15 backdrop-blur-xs text-[11px] font-semibold text-[#EEF5EF] truncate">
            <span
              className={`size-2 rounded-full shrink-0 ${statusDotColor}`}
              aria-hidden="true"
            />
            <span className="truncate">{zone.fecalStatus}</span>
          </span>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={
              isPlaying
                ? `Jeda video pratinjau Zona ${zone.code}`
                : `Putar video pratinjau Zona ${zone.code}`
            }
            aria-pressed={!isPlaying}
            className="size-11 sm:size-9 rounded-full bg-[#0E1712]/82 hover:bg-[#1C3327] border border-white/20 backdrop-blur-xs text-white flex items-center justify-center transition-colors duration-200 cursor-pointer shrink-0 focus-ring-on-dark"
          >
            {isPlaying ? (
              <Pause className="size-4" aria-hidden="true" />
            ) : (
              <Play className="size-4 translate-x-[0.5px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <p className="text-[11px] leading-4 text-[var(--text-secondary)] px-1 truncate">
        Video dataset publik · {demoClip.videoAttribution}
      </p>
    </div>
  );
}

const SENSOR_CARDS: {
  key: SensorKey;
  title: string;
  roleLabel: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    key: "fecalCamera",
    title: "Kamera RGB Feses 45°",
    roleLabel: "AI pemindai feses di sekam",
    Icon: Camera,
  },
  {
    key: "tempHumidity",
    title: "Sensor Suhu & Lembap",
    roleLabel: "Mikroklimat lantai & THI",
    Icon: Thermometer,
  },
  {
    key: "ammoniaGas",
    title: "Sensor Gas Amonia",
    roleLabel: "Indikator tren bau NH3",
    Icon: Wind,
  },
  {
    key: "floodLed",
    title: "Lampu LED 5000K",
    roleLabel: "Penerangan lantai saat pindai",
    Icon: Lightbulb,
  },
];

export default function BerandaPage() {
  const {
    barns,
    activeBarnId,
    user,
    findings,
    sensors,
    toggleSensor,
    setAllSensors,
  } = useBroverStore();
  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [roverModalOpen, setRoverModalOpen] = useState(false);
  const [roverModalTab, setRoverModalTab] = useState<
    "control" | "sync" | "sanitation"
  >("control");
  const [selectedZoneCode, setSelectedZoneCode] = useState<string>("B");
  const [weather, setWeather] = useState<WeatherForecastPayload>({
    source: "offline-cache",
    attribution: "Cache lokal offline",
    locationName: activeBarn?.location ?? "Ciampea, Bogor",
    currentTempC: 29,
    peakTempC: 34,
    peakHour: "13.00",
    conditionLabel: "Terik siang nanti",
    days: [],
  });

  const activeBarnLocation = activeBarn?.location ?? "";
  const activeBarnKey = activeBarn?.id ?? "";

  useEffect(() => {
    if (!activeBarnLocation) return;
    let active = true;
    fetch(`/api/weather?lokasi=${encodeURIComponent(activeBarnLocation)}`)
      .then((r) => r.json())
      .then((data: WeatherForecastPayload) => {
        if (active && typeof data?.peakTempC === "number") {
          setWeather(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeBarnLocation]);

  useEffect(() => {
    if (!activeBarn) return;
    const zones = getBarnZoneTelemetry(activeBarn).flat();
    const priorityZone =
      zones.find((z) => z.status === "Bahaya") ??
      zones.find((z) => z.status === "Waspada") ??
      zones[0];
    if (priorityZone) {
      setSelectedZoneCode(priorityZone.code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBarnKey]);

  if (!activeBarn) return null;

  const cycleDay = getCycleDayFromDoc(activeBarn.docEntryDate);
  const ageStd = getStrainStandardByAge(cycleDay, activeBarn.strain);
  const zoneGrid = getBarnZoneTelemetry(activeBarn);
  const flatZones = zoneGrid.flat();
  const barnFindings = findings.filter((f) => f.barnId === activeBarn.id);
  const summary = computeBarnSummary(activeBarn, flatZones, barnFindings);

  const activeZone: ZoneTelemetry =
    flatZones.find((z) => z.code === selectedZoneCode) ?? flatZones[0];

  const pendingFindings = barnFindings.filter(
    (f) => f.bucket === "perlu-dicek"
  );
  const topFinding =
    pendingFindings.find((f) => f.status === "Bahaya") ??
    pendingFindings[0] ??
    null;
  const pendingCount = summary.pendingCount;
  const priorityZoneCode =
    summary.criticalZones[0] ??
    topFinding?.zone ??
    flatZones[0]?.code ??
    "A";

  const sanitationDone =
    activeBarn.sanitation.brushedLitter &&
    activeBarn.sanitation.sprayedDisinfectant &&
    activeBarn.sanitation.driedBeforeDock;

  const weightProgressPct = Math.min(
    100,
    Math.max(
      8,
      Math.round(
        (activeBarn.abkNote.sampledWeightG / Math.max(1, ageStd.targetWeightG)) *
          100
      )
    )
  );
  const weightDeltaG =
    activeBarn.abkNote.sampledWeightG - ageStd.targetWeightG;

  const tempTone: RiskStatus =
    summary.overallThermalFit === "Sesuai Standar Umur"
      ? "Aman"
      : summary.peakTempC > ageStd.maxTempC + 2.5
        ? "Bahaya"
        : "Waspada";

  const ammoniaTone: RiskStatus =
    summary.worstAmmoniaTrend === "Lonjakan tinggi"
      ? "Bahaya"
      : summary.worstAmmoniaTrend === "Cenderung naik"
        ? "Waspada"
        : "Aman";

  const openRover = (tab: "control" | "sync" | "sanitation") => {
    setRoverModalTab(tab);
    setRoverModalOpen(true);
  };

  const activeSensorCount = Object.values(sensors).filter(Boolean).length;
  const allSensorsOn = activeSensorCount === SENSOR_CARDS.length;

  /* ==========================================================================
   * EMPTY STATE (Clean, Friendly, Zero Clutter)
   * ========================================================================== */
  if (!activeBarn.hasSyncedData) {
    return (
      <div className="max-w-[680px] mx-auto py-6 flex flex-col items-center text-center gap-6">
        <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 sm:p-12 elevation-card flex flex-col items-center gap-5 w-full">
          <div className="rounded-[22px] bg-[var(--surface-tint-sekam)] p-5">
            <Illustration variant="buku-kosong" className="w-48" />
          </div>
          <div className="flex flex-col gap-2 max-w-[420px]">
            <h1 className="font-display font-bold text-[26px] leading-8 text-[var(--text-primary)]">
              Mulai keliling pagi di {activeBarn.name}
            </h1>
            <p className="text-[15px] leading-6 text-[var(--text-secondary)]">
              Jalankan Rover menyusuri lorong kandang atau buka konsol Inspeksi
              Live untuk melihat zona mana yang perlu dicek.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link
              href="/inspeksi"
              className="h-11 px-5 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 focus-ring-brand"
            >
              <ScanEye className="size-[18px]" aria-hidden="true" />
              <span>Inspeksi Live</span>
            </Link>
            <Button
              type="button"
              variant="Outline"
              leftIcon={<RefreshCw className="size-[18px]" aria-hidden="true" />}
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
   * CALM, BREATHABLE BERANDA
   * 1) Hero Action Status + Weather with Attribution
   * 2) 3 Live Dynamic Barn Metrics (Suhu, Kelembapan & THI, Udara / Amonia)
   * 3) Interactive Barn Zone Map (A-H) + Selected Zone Card
   * 4) Panel 3: Panduan Umur, Pakan & Target Bobot (Official Strain Standard)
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
          className="self-start sm:self-auto h-11 px-4 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--surface-tint-brand)] border border-[var(--border-subtle)] shadow-[0_2px_8px_rgba(24,34,29,0.04)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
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
        {/* Left: Calm Editorial Priority Card */}
        <div className="relative overflow-hidden rounded-[var(--radius-2xl)] bg-gradient-to-br from-[#163A2A] via-[#1D4A36] to-[#2B6247] text-white p-6 sm:p-8 elevation-hero flex flex-col justify-between gap-6">
          {/* Soft organic contour decoration */}
          <svg
            viewBox="0 0 320 200"
            fill="none"
            aria-hidden="true"
            className="absolute right-0 bottom-0 w-72 opacity-20 pointer-events-none"
          >
            <circle
              cx="240"
              cy="170"
              r="110"
              stroke="#DCEADF"
              strokeWidth="1.5"
            />
            <circle
              cx="240"
              cy="170"
              r="74"
              stroke="#DCEADF"
              strokeWidth="1.5"
            />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
            <span className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-white/14 backdrop-blur-xs text-[12px] font-semibold text-[#EEF5EF]">
              <span className="relative flex size-2.5" aria-hidden="true">
                {pendingCount > 0 ? (
                  <>
                    <span className="absolute inset-0 rounded-full bg-[#FCD34D] animate-pulse-ring" />
                    <span className="relative inline-flex size-2.5 rounded-full bg-[#FCD34D]" />
                  </>
                ) : (
                  <span className="relative inline-flex size-2.5 rounded-full bg-[#6EE7B7]" />
                )}
              </span>
              {pendingCount > 0
                ? "Prioritas Pagi Ini"
                : "Pantauan Kandang Tenang"}
            </span>
            <span className="text-[13px] text-white/85 font-medium">
              {activeBarn.birdCount.toLocaleString("id-ID")} ekor ·{" "}
              {activeBarn.strain}
            </span>
          </div>

          <div className="relative z-10 flex flex-col gap-2 max-w-[500px]">
            <h2 className="font-display font-extrabold text-[26px] sm:text-[30px] leading-[1.2] tracking-[-0.4px] text-white">
              {pendingCount > 0
                ? `Cek Zona ${priorityZoneCode} terlebih dahulu.`
                : "Semua temuan utama sudah dicek."}
            </h2>
            <p className="text-[15px] leading-6 text-[#EEF5EF]">
              {pendingCount > 0
                ? topFinding
                  ? `${topFinding.title} di Zona ${topFinding.zone}. ${
                      pendingCount > 1
                        ? `Total ${pendingCount} temuan prioritas menunggu validasi lapangan.`
                        : "Periksa langsung dan tentukan tindak lanjut."
                    }`
                  : `Zona ${priorityZoneCode} memerlukan pengecekan langsung dari tim kandang.`
                : summary.criticalZones.length > 0
                  ? `Kondisi ${activeBarn.name} hari ini relatif tenang. Pantau Zona ${summary.criticalZones[0]} menjelang puncak panas siang.`
                  : `Kondisi ${activeBarn.name} hari ini terpantau stabil. Tetap pantau aliran udara menjelang siang.`}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5 pt-1">
            <Link
              href={
                pendingCount > 0
                  ? `/temuan?zona=${priorityZoneCode}`
                  : "/temuan"
              }
              className="h-11 px-5 rounded-full bg-[#F4FAF6] hover:bg-[#DCEADF] text-[#12301F] text-[14px] font-bold inline-flex items-center gap-2 transition-colors duration-200 shadow-xs focus-ring-on-dark"
            >
              <Camera className="size-4" aria-hidden="true" />
              <span>
                {pendingCount > 0
                  ? `Lihat ${pendingCount} Temuan`
                  : "Lihat Temuan"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <Link
              href="/inspeksi"
              className="h-11 px-4 rounded-full bg-white/16 hover:bg-white/24 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 focus-ring-on-dark"
            >
              <ScanEye className="size-4" aria-hidden="true" />
              <span>Inspeksi Live</span>
            </Link>

            <button
              type="button"
              onClick={() => openRover("control")}
              className="h-11 px-4 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-white text-[14px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-on-dark"
            >
              <Radio className="size-4" aria-hidden="true" />
              <span>Kendali Cepat</span>
            </button>
          </div>
        </div>

        {/* Right: Soft Atmospheric Weather Card with Honest Source Attribution */}
        <Link
          href="/tren"
          className="group rounded-[var(--radius-2xl)] bg-gradient-to-b from-white to-[#EEF5EF]/75 border border-[var(--border-subtle)] hover:border-[var(--hijau-400)] p-6 sm:p-7 elevation-card flex flex-col justify-between gap-4 transition-colors duration-200 focus-ring-brand"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[13px] font-semibold text-[var(--text-secondary)] block">
                Cuaca Siang Ini
              </span>
              <span className="text-[12px] text-[var(--text-secondary)] truncate block">
                {weather.locationName}
              </span>
            </div>
            <span className="size-9 rounded-full bg-[var(--bg-page)] group-hover:bg-[var(--bg-brand-subtle)] transition-colors duration-200 flex items-center justify-center text-[var(--text-brand)] shrink-0">
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
          </div>

          <div className="flex items-center gap-4 my-0.5">
            <SunCloudBadge />
            <div>
              <p className="font-display font-extrabold text-[38px] leading-10 tracking-[-0.8px] text-[var(--text-primary)]">
                {weather.peakTempC}°C
              </p>
              <p className="text-[13px] text-[var(--text-secondary)] mt-1">
                {weather.conditionLabel} · puncak {weather.peakHour}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="rounded-[16px] bg-white/90 border border-[var(--border-subtle)] px-4 py-3 text-[13px] leading-5 text-[var(--text-primary)]">
              <strong>Saran:</strong> Buka tirai & tambah air minum sejuk
              sebelum jam <strong>11.00</strong>.
            </div>
            <p className="text-[11px] leading-4 text-[var(--text-secondary)] px-1 truncate">
              {weather.attribution}
            </p>
          </div>
        </Link>
      </section>

      {/* 2B. STATUS SENSOR ROVER (Web-Controlled ON/OFF Panel while Rover is Powered On) */}
      <section
        aria-label="Status Sensor Rover"
        className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6 elevation-card flex flex-col gap-4 animate-enter-delay-1"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="size-11 rounded-full bg-[var(--hijau-900)] text-[#6EE7B7] flex items-center justify-center shrink-0">
              <Radio className="size-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-[18px] sm:text-[19px] text-[var(--text-primary)]">
                  Status Sensor Rover
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    activeSensorCount > 0
                      ? "bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)]"
                      : "bg-[var(--status-waspada-bg)] text-[var(--status-waspada-fg)]"
                  }`}
                >
                  <span
                    className={`size-2 rounded-full ${
                      activeSensorCount > 0
                        ? "bg-[var(--status-aman-solid)]"
                        : "bg-[var(--status-waspada-solid)]"
                    }`}
                  />
                  Rover Menyala · {activeSensorCount}/4 Sensor Aktif
                </span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
                Nyalakan atau matikan modul sensor langsung dari website saat
                Rover aktif di kandang
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setAllSensors(!allSensorsOn)}
              className="h-11 px-4 rounded-full bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[13px] font-bold text-[var(--text-brand)] inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer focus-ring-brand"
            >
              <Power className="size-4" aria-hidden="true" />
              <span>{allSensorsOn ? "Matikan Semua" : "Nyalakan Semua"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SENSOR_CARDS.map(({ key, title, roleLabel, Icon }) => {
            const isOn = sensors[key];
            return (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={isOn}
                onClick={() => toggleSensor(key)}
                className={`min-h-[84px] rounded-[18px] border p-3.5 text-left flex flex-col justify-between gap-2.5 transition-colors duration-200 cursor-pointer focus-ring-brand ${
                  isOn
                    ? "bg-[var(--bg-canvas)] border-[var(--border-subtle)] hover:border-[var(--hijau-400)]"
                    : "bg-[var(--bg-canvas)]/55 border-[var(--border-subtle)] opacity-75 hover:opacity-100"
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div
                    className={`size-9 rounded-full flex items-center justify-center shrink-0 ${
                      isOn
                        ? "bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </div>

                  <div className="inline-flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        isOn
                          ? "bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)]"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          isOn
                            ? "bg-[var(--status-aman-solid)]"
                            : "bg-[var(--text-secondary)]"
                        }`}
                      />
                      {isOn ? "NYALA" : "MATI"}
                    </span>
                    <span
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 flex items-center ${
                        isOn ? "bg-[var(--bg-brand)]" : "bg-[#CBD5C8]"
                      }`}
                    >
                      <span
                        className={`size-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          isOn ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </span>
                  </div>
                </div>

                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[var(--text-primary)] truncate">
                    {title}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)] truncate">
                    {roleLabel}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. THREE DYNAMIC BARN TELEMETRY CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 animate-enter-delay-1">
        {(
          [
            {
              label: "Suhu Kandang",
              value: sensors.tempHumidity
                ? `${summary.peakTempC.toFixed(1).replace(".", ",")} °C`
                : "Sensor Mati",
              hint: sensors.tempHumidity
                ? `${summary.overallThermalFit} · Zona ${summary.peakZoneCode}`
                : "Nyalakan Sensor Suhu & Lembap di atas",
              tone: sensors.tempHumidity ? tempTone : ("Aman" as RiskStatus),
              isOff: !sensors.tempHumidity,
              Icon: Thermometer,
            },
            {
              label: "Kelembapan & THI",
              value: sensors.tempHumidity
                ? `${summary.avgHumidityPct} %`
                : "Sensor Mati",
              hint: sensors.tempHumidity
                ? `THI ${summary.maxThi} (${summary.thiInfo.label})`
                : "Nyalakan Sensor Suhu & Lembap di atas",
              tone: sensors.tempHumidity
                ? summary.thiInfo.status
                : ("Aman" as RiskStatus),
              isOff: !sensors.tempHumidity,
              Icon: Droplets,
            },
            {
              label: "Udara / Amonia",
              value: sensors.ammoniaGas
                ? summary.worstAmmoniaTrend
                : "Sensor Mati",
              hint: sensors.ammoniaGas
                ? "Tren kualitatif di ketinggian ayam"
                : "Nyalakan Sensor Gas Amonia di atas",
              tone: sensors.ammoniaGas ? ammoniaTone : ("Aman" as RiskStatus),
              isOff: !sensors.ammoniaGas,
              Icon: Wind,
            },
          ] as const
        ).map((item) => {
          const ItemIcon = item.Icon;
          const badgeStyle = item.isOff
            ? "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            : item.tone === "Bahaya"
              ? "bg-[var(--status-bahaya-bg)] text-[var(--status-bahaya-fg)]"
              : item.tone === "Waspada"
                ? "bg-[var(--status-waspada-bg)] text-[var(--status-waspada-fg)]"
                : "bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)]";
          return (
            <Link
              key={item.label}
              href="/tren"
              className="rounded-[var(--radius-xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--hijau-400)] p-5 elevation-card flex items-center gap-4 transition-colors duration-200 focus-ring-brand"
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
                <p className="text-[22px] sm:text-[23px] leading-7 font-bold text-[var(--text-primary)] truncate">
                  {item.value}
                </p>
                <p
                  title={item.hint}
                  className="text-[12px] text-[var(--text-secondary)] truncate mt-0.5"
                >
                  {item.hint}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* 4. VISUAL BARN ZONE MAP (Clean, Quiet, Interactive) */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-start animate-enter-delay-2">
        {/* Clean Barn Floorplan */}
        <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-7 elevation-card flex flex-col justify-start gap-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="font-display font-bold text-[20px] leading-7 text-[var(--text-primary)]">
                Peta Kandang
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)]">
                Ketuk petak untuk melihat kondisi tiap bagian kandang
              </p>
            </div>

            <span className="px-3 py-1 rounded-full bg-[var(--surface-tint)] text-[12px] font-medium text-[var(--text-secondary)]">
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
                          bg: "bg-[var(--status-bahaya-bg)] border-[var(--status-bahaya-solid)] text-[var(--status-bahaya-fg)]",
                          Icon: OctagonAlert,
                        }
                      : zone.status === "Waspada"
                        ? {
                            bg: "bg-[var(--status-waspada-bg)] border-[var(--status-waspada-solid)] text-[var(--status-waspada-fg)]",
                            Icon: TriangleAlert,
                          }
                        : {
                            bg: "bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] hover:border-[var(--hijau-400)]",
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
                              className="absolute size-4 rounded-full bg-[var(--status-bahaya-solid)]/45 animate-pulse-ring"
                              aria-hidden="true"
                            />
                          )}
                          <ZIcon
                            className={`relative size-3.5 sm:size-4 ${
                              zone.status === "Aman"
                                ? "text-[var(--status-aman-solid)]"
                                : ""
                            }`}
                            aria-hidden="true"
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

        {/* Selected Zone Focused Summary Card */}
        <div
          key={`${activeBarn.id}-${activeZone.code}`}
          className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-7 elevation-card flex flex-col justify-between gap-5 animate-enter"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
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

          <ZoneVideoPreview zone={activeZone} />

          <div className="grid grid-cols-3 gap-2.5 rounded-[18px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4">
            <div className="min-w-0">
              <p className="text-[12px] text-[var(--text-secondary)]">Suhu</p>
              <p className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                {activeZone.tempC.toFixed(1).replace(".", ",")}°
              </p>
            </div>
            <div className="border-l border-[var(--border-subtle)] pl-3 min-w-0">
              <p className="text-[12px] text-[var(--text-secondary)]">Lembap</p>
              <p className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                {activeZone.humidityPct}%
              </p>
            </div>
            <div className="border-l border-[var(--border-subtle)] pl-3 min-w-0">
              <p className="text-[12px] text-[var(--text-secondary)] truncate">
                Feses RGB
              </p>
              <p className="text-[15px] font-bold text-[var(--text-primary)] mt-1 inline-flex items-center gap-1 whitespace-nowrap">
                <ScanEye
                  className="size-4 text-[var(--text-brand)] shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {activeZone.fecalCandidates > 0
                    ? `${activeZone.fecalCandidates} titik`
                    : "Normal"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="Secondary">{activeZone.thermalFit}</Badge>
            <Badge variant="Outline">THI {activeZone.thi}</Badge>
            <Badge variant="Sekam">NH3: {activeZone.ammoniaTrend}</Badge>
          </div>

          <p className="text-[14px] leading-6 text-[var(--text-primary)]">
            {activeZone.note}
          </p>

          <div className="flex items-center justify-between gap-3 pt-1">
            <Link
              href={`/temuan?zona=${activeZone.code}`}
              className="flex-1 h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors duration-200 focus-ring-brand"
            >
              <span>Periksa Zona {activeZone.code}</span>
            </Link>

            {!sanitationDone && (
              <button
                type="button"
                aria-label="Ceklis bersih roda Rover"
                onClick={() => openRover("sanitation")}
                title="Ceklis bersih roda Rover"
                className="size-11 rounded-[12px] bg-[var(--surface-tint-sekam)] hover:bg-[var(--border-tint-sekam)] border border-[var(--border-tint-sekam)] text-[var(--text-sekam-strong)] flex items-center justify-center shrink-0 transition-colors duration-200 cursor-pointer focus-ring-brand"
              >
                <ShieldCheck className="size-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 5. PANEL 3: PANDUAN UMUR, PAKAN & TARGET BOBOT */}
      <section className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7 elevation-card flex flex-col gap-5 animate-enter-delay-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[12px] font-semibold text-[var(--text-brand)]">
                Panduan Umur, Pakan & Target Bobot
              </span>
              <Badge variant="Secondary">{activeBarn.strain}</Badge>
              <Badge variant="Outline">{activeBarn.houseType}</Badge>
            </div>
            <h2 className="font-display font-bold text-[20px] leading-7 text-[var(--text-primary)]">
              Fase {ageStd.phase} · Pakan {ageStd.feedType}
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Rentang ideal Hari ke-{cycleDay}:{" "}
              {ageStd.minTempC.toFixed(1).replace(".", ",")} sampai{" "}
              {ageStd.maxTempC.toFixed(1).replace(".", ",")} °C · Kelembapan{" "}
              {ageStd.minRhPct}-{ageStd.maxRhPct}%
            </p>
          </div>

          <Link
            href="/lainnya?buka=kandang"
            className="self-start sm:self-auto h-11 px-4 rounded-full bg-[var(--surface-tint)] hover:bg-[var(--bg-strong)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2 transition-colors duration-200 focus-ring-brand shrink-0"
          >
            <span>Perbarui Catatan ABK</span>
            <ArrowRight className="size-4 text-[var(--text-brand)]" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card A: Fase & Pakan */}
          <div className="rounded-[18px] bg-[var(--surface-tint-sekam)] border border-[var(--border-tint-sekam)] p-4 flex items-start gap-3.5">
            <div className="size-11 rounded-full bg-[var(--bg-surface)] border border-[var(--border-tint-sekam)] text-[var(--text-sekam-strong)] flex items-center justify-center shrink-0">
              <Wheat className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[var(--text-sekam-strong)]">
                Tahap Pakan & Umur
              </p>
              <p className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                Pakan {ageStd.feedType}
              </p>
              <p className="text-[12px] text-[var(--text-secondary)] mt-1">
                Fase {ageStd.phase} · Konsumsi hari ini{" "}
                {activeBarn.abkNote.feedKgToday.toLocaleString("id-ID")} kg
              </p>
            </div>
          </div>

          {/* Card B: Target Bobot vs Sampling */}
          <div className="rounded-[18px] bg-[var(--surface-tint-brand)] border border-[var(--border-tint-brand)] p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-start gap-3">
              <div className="size-11 rounded-full bg-[var(--bg-surface)] border border-[var(--border-tint-brand)] text-[var(--text-brand)] flex items-center justify-center shrink-0">
                <Scale className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[var(--text-brand)]">
                  Sampling vs Target {activeBarn.strain}
                </p>
                <p className="text-[18px] font-bold text-[var(--text-primary)] mt-0.5">
                  {activeBarn.abkNote.sampledWeightG.toLocaleString("id-ID")} g{" "}
                  <span className="text-[13px] font-medium text-[var(--text-secondary)]">
                    / {ageStd.targetWeightG.toLocaleString("id-ID")} g
                  </span>
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--bg-brand)]"
                  style={{ width: `${weightProgressPct}%` }}
                />
              </div>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {weightDeltaG >= 0
                  ? `+${weightDeltaG.toLocaleString("id-ID")} g dari target fase`
                  : `${weightDeltaG.toLocaleString("id-ID")} g dari target fase`}
              </p>
            </div>
          </div>

          {/* Card C: Estimasi FCR & Catatan Harian */}
          <div className="rounded-[18px] bg-[var(--surface-tint)] border border-[var(--border-subtle)] p-4 flex flex-col justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                Estimasi FCR & Deplesi
              </p>
              <p className="text-[22px] leading-7 font-bold text-[var(--text-primary)] mt-1">
                FCR {summary.fcrEstimate.toFixed(2).replace(".", ",")}
              </p>
            </div>
            <p className="text-[12px] leading-5 text-[var(--text-secondary)]">
              Deplesi tercatat {activeBarn.abkNote.depletionBirds} ekor ·{" "}
              {summary.overallThermalFit}
            </p>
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
