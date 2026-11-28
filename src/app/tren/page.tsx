"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  CloudSun,
  Droplets,
  Gauge,
  Thermometer,
  Wind,
} from "lucide-react";
import { StatusBadge, Tabs } from "@/components/ui/primitives";
import { computeBarnSummary } from "@/lib/brover-ai";
import {
  getBarnZoneTelemetry,
  getCycleDayFromDoc,
  getStrainStandardByAge,
  useBroverStore,
} from "@/lib/store";
import type { WeatherForecastPayload } from "@/app/api/weather/route";

type TimeRange = "hari-ini" | "7-hari" | "satu-siklus";

function formatIdDecimal(val: number): string {
  return val.toFixed(1).replace(".", ",");
}

function buildClientOfflineWeatherFallback(
  locationName: string
): WeatherForecastPayload {
  return {
    source: "offline-cache",
    attribution: "Cache lokal offline",
    locationName,
    currentTempC: 29.4,
    peakTempC: 34,
    peakHour: "13.00",
    conditionLabel: "Cerah terik siang hari",
    days: [
      {
        dayLabel: "Hari ini",
        summary: "Panas sampai 34 °C siang nanti",
        maxTempC: 34,
        status: "Waspada",
      },
      {
        dayLabel: "Besok",
        summary: "32 °C, hujan sore",
        maxTempC: 32,
        status: "Aman",
      },
      {
        dayLabel: "Lusa",
        summary: "33 °C, cerah berawan",
        maxTempC: 33,
        status: "Aman",
      },
    ],
  };
}

export default function TrenDanCuacaPage() {
  const { barns, activeBarnId, findings } = useBroverStore();
  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [range, setRange] = useState<TimeRange>("hari-ini");
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);
  const [weather, setWeather] = useState<WeatherForecastPayload | null>(null);

  const barnLocation = activeBarn?.location ?? "Ciampea, Bogor";

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    fetch(`/api/weather?lokasi=${encodeURIComponent(barnLocation)}`, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error("Weather request failed");
        return r.json();
      })
      .then((data: WeatherForecastPayload) => {
        if (mounted) setWeather(data);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setWeather(buildClientOfflineWeatherFallback(barnLocation));
      });
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [barnLocation]);

  const cycleDay = activeBarn ? getCycleDayFromDoc(activeBarn.docEntryDate) : 18;
  const activeStrain = activeBarn?.strain ?? "Cobb 500";
  const std = getStrainStandardByAge(cycleDay, activeStrain);

  const zoneTelemetry = useMemo(
    () => (activeBarn ? getBarnZoneTelemetry(activeBarn).flat() : []),
    [activeBarn]
  );

  const summary = useMemo(() => {
    if (!activeBarn) return null;
    return computeBarnSummary(activeBarn, zoneTelemetry, findings);
  }, [activeBarn, zoneTelemetry, findings]);

  const maxHumidityPct = useMemo(() => {
    if (zoneTelemetry.length === 0) return 75;
    return Math.max(...zoneTelemetry.map((z) => z.humidityPct));
  }, [zoneTelemetry]);

  const peakTempC = summary?.peakTempC ?? 31.8;
  const avgTempC = summary?.avgTempC ?? 28.4;
  const peakZoneCode = summary?.peakZoneCode ?? "B";
  const avgHumidityPct = summary?.avgHumidityPct ?? 72;
  const maxThi = summary?.maxThi ?? 84.1;
  const thiInfo = summary?.thiInfo ?? {
    status: "Waspada" as const,
    label: "Waspada stres panas (THI > 79)",
  };
  const worstAmmonia = summary?.worstAmmoniaTrend ?? "Cenderung naik";

  const series = useMemo(() => {
    const ammoniaNote =
      worstAmmonia === "Lonjakan tinggi"
        ? `Tren amonia melonjak di Zona ${peakZoneCode} sejak pagi`
        : worstAmmonia === "Cenderung naik"
          ? `Tren amonia cenderung naik mengikuti kelembapan Zona ${peakZoneCode}`
          : "Tren amonia stabil di seluruh petak zona kandang";

    if (range === "7-hari") {
      const weeklyPeak = Math.max(std.minTempC, Number((peakTempC - 0.8).toFixed(1)));
      const weeklyAvg = Number((avgTempC - 0.4).toFixed(1));
      const baseRh = Math.max(55, avgHumidityPct - 6);
      const offsets = [-4, -1, -2, 4, 8, 2, 0];
      const days = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
      const bars = days.map((label, idx) => {
        const rh = Math.min(94, Math.max(52, Math.round(baseRh + offsets[idx])));
        return {
          label,
          pct: Math.min(92, Math.max(38, rh)),
          value: `${rh}%`,
          active: idx === 4,
        };
      });
      return {
        axes: days,
        heroTemp: formatIdDecimal(weeklyPeak),
        heroCaption: `Puncak 7 hari · Zona ${peakZoneCode}`,
        avgTemp: `${formatIdDecimal(weeklyAvg)} °C`,
        curvePath:
          "M 16 96 L 72 88 L 128 80 L 184 64 L 240 52 L 296 42 L 348 34",
        areaPath:
          "M 16 96 L 72 88 L 128 80 L 184 64 L 240 52 L 296 42 L 348 34 L 348 134 L 16 134 Z",
        bars,
        humidityCaption: `Rata-rata 7 hari ${avgHumidityPct}% · Puncak ${maxHumidityPct}%`,
        ammoniaSummary: ammoniaNote,
      };
    }

    if (range === "satu-siklus") {
      const cycleAvg = Number(((avgTempC + std.maxTempC) / 2).toFixed(1));
      let labels: string[];
      if (cycleDay <= 1) {
        labels = ["H-0 (DOC)", "H-1"];
      } else if (cycleDay < 5) {
        labels = Array.from({ length: cycleDay }, (_, i) => `H-${i + 1}`);
      } else {
        const candidates = [
          1,
          Math.round(cycleDay * 0.25),
          Math.round(cycleDay * 0.5),
          Math.round(cycleDay * 0.75),
          cycleDay,
        ];
        const uniqueDays: number[] = [];
        for (const d of candidates) {
          const clamped = Math.max(1, Math.min(cycleDay, d));
          const prev = uniqueDays[uniqueDays.length - 1] ?? 0;
          if (clamped > prev) {
            uniqueDays.push(clamped);
          }
        }
        if (uniqueDays[uniqueDays.length - 1] !== cycleDay) {
          uniqueDays[uniqueDays.length - 1] = cycleDay;
        }
        labels = uniqueDays.map((d) => `H-${d}`);
      }

      const startRh = Math.max(54, avgHumidityPct - 12);
      const count = labels.length;
      const bars = labels.map((label, idx) => {
        const frac = count > 1 ? idx / (count - 1) : 1;
        const rh = Math.round(startRh + (maxHumidityPct - startRh) * frac);
        return {
          label,
          pct: Math.min(94, Math.max(40, rh)),
          value: `${rh}%`,
          active: idx === count - 1,
        };
      });
      return {
        axes: labels,
        heroTemp: formatIdDecimal(peakTempC),
        heroCaption: `Puncak siklus berjalan · Zona ${peakZoneCode}`,
        avgTemp: `${formatIdDecimal(cycleAvg)} °C`,
        curvePath: "M 16 34 L 96 50 L 178 68 L 262 58 L 348 42",
        areaPath:
          "M 16 34 L 96 50 L 178 68 L 262 58 L 348 42 L 348 134 L 16 134 Z",
        bars,
        humidityCaption: `Tren kelembapan H-1 hingga H-${cycleDay} (puncak ${maxHumidityPct}%)`,
        ammoniaSummary: ammoniaNote,
      };
    }

    // Default: hari-ini (anchored directly to active barn's live zone summary)
    const todaySlots = [
      { label: "06", rh: Math.max(55, avgHumidityPct - 4) },
      { label: "09", rh: Math.max(58, avgHumidityPct + 1) },
      { label: "12", rh: maxHumidityPct, active: true },
      { label: "15", rh: Math.max(60, maxHumidityPct - 4) },
      { label: "18", rh: Math.max(56, avgHumidityPct) },
    ];
    return {
      axes: ["06.00", "09.00", "12.00", "15.00", "18.00"],
      heroTemp: formatIdDecimal(peakTempC),
      heroCaption: `Puncak hari ini di Zona ${peakZoneCode}`,
      avgTemp: `${formatIdDecimal(avgTempC)} °C`,
      curvePath:
        "M 16 112 L 58 98 L 106 82 L 158 56 L 214 34 L 268 24 L 316 32 L 348 48",
      areaPath:
        "M 16 112 L 58 98 L 106 82 L 158 56 L 214 34 L 268 24 L 316 32 L 348 48 L 348 134 L 16 134 Z",
      bars: todaySlots.map((slot) => ({
        label: slot.label,
        pct: Math.min(94, Math.max(40, slot.rh)),
        value: `${slot.rh}%`,
        active: slot.active,
      })),
      humidityCaption: `Puncak hari ini ${maxHumidityPct}% · rata-rata ${avgHumidityPct}%`,
      ammoniaSummary: ammoniaNote,
    };
  }, [
    range,
    peakTempC,
    avgTempC,
    peakZoneCode,
    avgHumidityPct,
    maxHumidityPct,
    worstAmmonia,
    cycleDay,
    std.minTempC,
    std.maxTempC,
  ]);

  const forecastDays = weather?.days ?? [
    {
      dayLabel: "Hari ini",
      summary: "Panas sampai 34 °C siang nanti",
      maxTempC: 34,
      status: "Waspada" as const,
    },
    {
      dayLabel: "Besok",
      summary: "32 °C, hujan sore",
      maxTempC: 32,
      status: "Aman" as const,
    },
    {
      dayLabel: "Lusa",
      summary: "33 °C, cerah berawan",
      maxTempC: 33,
      status: "Aman" as const,
    },
  ];

  return (
    <div className="flex flex-col gap-7">
      {/* Clean Header + Time Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label="Kembali ke Beranda"
            className="size-11 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center text-[var(--text-primary)] focus-ring-brand shrink-0"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <div>
            <h1 className="font-display font-bold text-[26px] leading-8 tracking-[-0.3px] text-[var(--text-primary)]">
              Tren Suhu & Cuaca
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)]">
              {activeBarn?.name ?? "Kandang A"} · {activeStrain} · Hari ke-
              {cycleDay} ({std.phase})
            </p>
          </div>
        </div>

        <Tabs
          value={range}
          onChange={(next) => {
            setRange(next);
            setSelectedBarIdx(null);
          }}
          options={[
            { value: "hari-ini", label: "Hari ini" },
            { value: "7-hari", label: "7 hari" },
            { value: "satu-siklus", label: "Satu siklus" },
          ]}
        />
      </div>

      {/* Main Charts Row */}
      <div
        key={`${activeBarn?.id ?? "default"}-${range}`}
        className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-stretch animate-enter"
      >
        {/* Left: Dark Forest Telemetry Card (High-contrast barn legibility) */}
        <section className="rounded-[var(--radius-2xl)] bg-[var(--bg-telemetry-dark)] border border-[#24372D] text-white p-6 sm:p-8 shadow-[0_16px_36px_-14px_rgba(18,48,31,0.35)] flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-full bg-white/10 flex items-center justify-center text-[#B9D5C0] shrink-0">
                <Thermometer className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[19px] text-white">
                  Suhu di Lantai Ayam
                </h2>
                <p className="text-[12px] text-[#B9D5C0]">
                  Terakhir dicatat {activeBarn?.lastSyncedAt ?? "07.42"} ·{" "}
                  {activeStrain}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#6EE7B7]">
              Aktif
              <span className="size-2.5 rounded-full bg-[#4ADE80]" />
            </span>
          </div>

          <div>
            <p className="text-[46px] leading-[50px] font-bold tracking-[-1px] text-white">
              {series.heroTemp}
              <span className="text-[22px] font-semibold text-[#DCEADF] ml-1">
                °C
              </span>
            </p>
            <p className="text-[13px] text-[#DCEADF] mt-1">
              {series.heroCaption} · Standar {activeStrain} hari ke-{cycleDay}:{" "}
              {formatIdDecimal(std.minTempC)} sampai{" "}
              {formatIdDecimal(std.maxTempC)} °C
            </p>
          </div>

          {/* Clean Dotted Telemetry Curve */}
          <div className="w-full">
            <svg
              viewBox="0 0 364 148"
              className="w-full h-38 overflow-visible"
              role="img"
              aria-label={`Grafik suhu kandang ${activeBarn?.name ?? ""}`}
            >
              <defs>
                <linearGradient id="emeraldFade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {[28, 62, 96, 130].map((y, idx) => (
                <g key={y}>
                  <line
                    x1="28"
                    y1={y}
                    x2="352"
                    y2={y}
                    stroke="#FFFFFF"
                    strokeOpacity="0.14"
                    strokeDasharray="2 4"
                  />
                  <text x="0" y={y + 4} fill="#CFE2D4" fontSize="11">
                    {[34, 31, 28, 25][idx]}°
                  </text>
                </g>
              ))}
              <path d={series.areaPath} fill="url(#emeraldFade)" />
              <path
                d={series.curvePath}
                fill="none"
                stroke="#6EE7B7"
                strokeWidth="2.8"
                strokeLinecap="round"
                className="animate-draw-curve"
              />
            </svg>
            <div className="flex items-center justify-between text-[12px] text-[#CFE2D4] pl-7 pr-2 pt-1">
              {series.axes.map((ax, idx) => (
                <span key={`${ax}-${idx}`}>{ax}</span>
              ))}
            </div>
          </div>

          {/* Official Age Comfort Reference + THI Readout */}
          <div className="flex flex-col gap-2">
            {[
              { label: "Rata-rata seluruh zona", val: series.avgTemp },
              {
                label: `Batas nyaman ${activeStrain} (H-${cycleDay})`,
                val: `${formatIdDecimal(std.minTempC)} - ${formatIdDecimal(
                  std.maxTempC
                )} °C`,
              },
              {
                label: `Indeks THI puncak (Zona ${peakZoneCode})`,
                val: `${formatIdDecimal(maxThi)} · Ambang waspada THI > 79`,
              },
            ].map((r) => (
              <div
                key={r.label}
                className="min-h-11 px-4 py-2 rounded-[14px] bg-white/8 flex flex-wrap items-center justify-between gap-2 text-[13px]"
              >
                <span className="text-[#DCEADF]">{r.label}</span>
                <span className="text-[#6EE7B7] font-bold">{r.val}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Humidity Card + THI Alert Callout + Ammonia Card */}
        <div className="flex flex-col gap-5 justify-between">
          <section className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-7 shadow-[0_10px_30px_-14px_rgba(24,34,29,0.05)] flex flex-col justify-between gap-5 flex-1">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-full bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] flex items-center justify-center shrink-0">
                <Droplets className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                  Kelembapan Kandang
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {series.humidityCaption} (standar {std.minRhPct}-
                  {std.maxRhPct}%)
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-end justify-between gap-2.5 h-44">
              {series.bars.map((bar, idx) => {
                const isHighlighted =
                  selectedBarIdx !== null
                    ? selectedBarIdx === idx
                    : Boolean(bar.active);
                return (
                  <button
                    key={`${bar.label}-${idx}`}
                    type="button"
                    onClick={() => setSelectedBarIdx(idx)}
                    aria-label={`Kelembapan waktu ${bar.label}: ${bar.value}`}
                    className="flex-1 flex flex-col items-center justify-end gap-2 h-full cursor-pointer group focus-ring-brand rounded-[12px] p-1"
                  >
                    <span
                      className={`text-[11px] font-semibold transition-colors duration-200 ${
                        isHighlighted
                          ? "text-[var(--text-brand)] font-bold"
                          : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {bar.value}
                    </span>
                    <div className="w-full max-w-[42px] bg-[var(--bg-subtle)] group-hover:bg-[var(--bg-strong)] rounded-full h-28 flex items-end overflow-hidden p-0.5 transition-colors duration-200">
                      <div
                        style={{ height: `${bar.pct}%` }}
                        className={`w-full rounded-full transition-colors duration-200 ${
                          isHighlighted
                            ? "bg-gradient-to-b from-[#4E8A68] to-[#1D4A36]"
                            : "bg-[var(--border-default)] group-hover:bg-[var(--border-strong)]"
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[12px] transition-colors duration-200 ${
                        isHighlighted
                          ? "font-bold text-[var(--text-brand)]"
                          : "font-medium text-[var(--text-secondary)]"
                      }`}
                    >
                      {bar.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Explicit THI Readout + Threshold Callout (THI > 79) */}
          <section className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="size-11 rounded-full bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] flex items-center justify-center shrink-0">
                  <Gauge className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Temperature-Humidity Index (THI)
                  </p>
                  <h3 className="font-display font-bold text-[18px] text-[var(--text-primary)]">
                    THI Puncak {formatIdDecimal(maxThi)} · Zona {peakZoneCode}
                  </h3>
                </div>
              </div>
              <StatusBadge status={thiInfo.status} />
            </div>
            <p className="text-[13px] leading-5 text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">
                {thiInfo.label}.
              </strong>{" "}
              Ambang waspada stres panas broiler dimulai pada{" "}
              <strong className="text-[var(--text-primary)]">THI &gt; 79</strong>{" "}
              (bahaya berat mulai THI 84). Standar nyaman {activeStrain} hari
              ke-{cycleDay}: suhu {formatIdDecimal(std.minTempC)} sampai{" "}
              {formatIdDecimal(std.maxTempC)} °C dan RH {std.minRhPct}-
              {std.maxRhPct}%.
            </p>
          </section>

          {/* Simple Qualitative Ammonia Trend Card */}
          <section className="rounded-[24px] bg-[var(--surface-tint-sekam)] border border-[var(--border-tint-sekam)] p-5 flex items-start gap-4">
            <div className="size-11 rounded-full bg-[var(--bg-surface)] text-[var(--text-sekam-strong)] flex items-center justify-center shrink-0">
              <Wind className="size-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display font-bold text-[17px] text-[var(--text-primary)]">
                {series.ammoniaSummary}
              </h3>
              <p className="text-[13px] leading-5 text-[var(--text-sekam-strong)]">
                Status tren gas NH3: <strong>{worstAmmonia}</strong>. Periksa
                sekam yang basah di bawah tempat minum dan bantu sirkulasi udara.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Simple 3-Day Weather Strip with Dynamic Location & Attribution */}
      <section className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-7 shadow-[0_10px_30px_-14px_rgba(24,34,29,0.05)] flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
              Prakiraan Cuaca 3 Hari
            </h2>
            <span className="text-[12px] font-semibold text-[var(--text-brand)]">
              {weather?.locationName ?? barnLocation}
            </span>
          </div>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {weather?.attribution ??
              "Memuat sumber prakiraan BMKG dan Open-Meteo..."}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {forecastDays.map((d) => (
            <div
              key={d.dayLabel}
              className="rounded-[20px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-11 rounded-full bg-[var(--bg-surface)] text-[var(--text-brand)] flex items-center justify-center shrink-0">
                  <CloudSun className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    {d.dayLabel}
                  </p>
                  <p className="text-[14px] leading-5 font-bold text-[var(--text-primary)]">
                    {d.summary}
                  </p>
                </div>
              </div>
              <StatusBadge status={d.status} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
