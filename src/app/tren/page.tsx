"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  CloudSun,
  Droplets,
  Thermometer,
  Wind,
} from "lucide-react";
import { StatusBadge, Tabs } from "@/components/ui/primitives";
import {
  getCycleDayFromDoc,
  getStrainStandardByAge,
  useBroverStore,
} from "@/lib/store";
import type { WeatherForecastPayload } from "@/app/api/weather/route";

type TimeRange = "hari-ini" | "7-hari" | "satu-siklus";

const RANGE_SERIES: Record<
  TimeRange,
  {
    axes: string[];
    heroTemp: string;
    avgTemp: string;
    curvePath: string;
    areaPath: string;
    bars: { label: string; pct: number; value: string; active?: boolean }[];
    ammoniaSummary: string;
  }
> = {
  "hari-ini": {
    axes: ["06.00", "09.00", "12.00", "15.00", "18.00"],
    heroTemp: "31,8",
    avgTemp: "28,4 °C",
    curvePath:
      "M 16 112 L 58 98 L 106 82 L 158 56 L 214 34 L 268 24 L 316 32 L 348 48",
    areaPath:
      "M 16 112 L 58 98 L 106 82 L 158 56 L 214 34 L 268 24 L 316 32 L 348 48 L 348 134 L 16 134 Z",
    bars: [
      { label: "06", pct: 48, value: "74%" },
      { label: "09", pct: 62, value: "78%" },
      { label: "12", pct: 86, value: "86%", active: true },
      { label: "15", pct: 78, value: "82%" },
      { label: "18", pct: 60, value: "76%" },
    ],
    ammoniaSummary: "Amonia mulai naik sejak pagi di jalur tengah",
  },
  "7-hari": {
    axes: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
    heroTemp: "30,4",
    avgTemp: "27,9 °C",
    curvePath:
      "M 16 96 L 72 88 L 128 80 L 184 64 L 240 52 L 296 42 L 348 34",
    areaPath:
      "M 16 96 L 72 88 L 128 80 L 184 64 L 240 52 L 296 42 L 348 34 L 348 134 L 16 134 Z",
    bars: [
      { label: "Sen", pct: 52, value: "72%" },
      { label: "Sel", pct: 60, value: "75%" },
      { label: "Rab", pct: 56, value: "74%" },
      { label: "Kam", pct: 74, value: "80%" },
      { label: "Jum", pct: 84, value: "84%", active: true },
      { label: "Sab", pct: 70, value: "79%" },
      { label: "Min", pct: 64, value: "77%" },
    ],
    ammoniaSummary: "Cenderung naik bertahap mengikuti umur ayam",
  },
  "satu-siklus": {
    axes: ["H-3", "H-7", "H-11", "H-15", "H-18"],
    heroTemp: "31,8",
    avgTemp: "29,1 °C",
    curvePath: "M 16 34 L 96 50 L 178 68 L 262 58 L 348 42",
    areaPath:
      "M 16 34 L 96 50 L 178 68 L 262 58 L 348 42 L 348 134 L 16 134 Z",
    bars: [
      { label: "H-3", pct: 46, value: "62%" },
      { label: "H-7", pct: 56, value: "67%" },
      { label: "H-11", pct: 64, value: "72%" },
      { label: "H-15", pct: 78, value: "81%" },
      { label: "H-18", pct: 86, value: "84%", active: true },
    ],
    ammoniaSummary: "Sekam mulai lembap memasuki minggu ketiga",
  },
};

export default function TrenDanCuacaPage() {
  const { barns, activeBarnId } = useBroverStore();
  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [range, setRange] = useState<TimeRange>("hari-ini");
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);
  const [weather, setWeather] = useState<WeatherForecastPayload | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/weather")
      .then((r) => r.json())
      .then((data: WeatherForecastPayload) => {
        if (mounted) setWeather(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const cycleDay = activeBarn ? getCycleDayFromDoc(activeBarn.docEntryDate) : 18;
  const std = getStrainStandardByAge(cycleDay, activeBarn?.strain ?? "Cobb 500");
  const series = RANGE_SERIES[range];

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
            className="size-11 rounded-full bg-white border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center text-[var(--text-primary)] focus-ring-brand"
          >
            <ChevronLeft className="size-5" />
          </Link>
          <div>
            <h1 className="font-display font-bold text-[26px] leading-8 tracking-[-0.3px] text-[var(--text-primary)]">
              Tren Suhu & Cuaca
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)]">
              {activeBarn?.name ?? "Kandang A"} · Hari ke-{cycleDay}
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
        key={range}
        className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-stretch animate-enter"
      >
        {/* Left: biobot.farm Dark Forest Telemetry Card (High-contrast barn legibility) */}
        <section className="rounded-[var(--radius-2xl)] bg-[var(--bg-telemetry-dark)] text-white p-6 sm:p-8 shadow-[0_16px_36px_-14px_rgba(18,48,31,0.35)] flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-full bg-white/10 flex items-center justify-center text-[#B9D5C0]">
                <Thermometer className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[19px] text-white">
                  Suhu di Lantai Ayam
                </h2>
                <p className="text-[12px] text-[#B9D5C0]">
                  Terakhir dicatat {activeBarn?.lastSyncedAt ?? "07.42"}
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
              Suhu ideal umur hari ke-{cycleDay}: {std.minTempC}–{std.maxTempC} °C
            </p>
          </div>

          {/* Clean Dotted Telemetry Curve */}
          <div className="w-full">
            <svg
              viewBox="0 0 364 148"
              className="w-full h-38 overflow-visible"
              role="img"
              aria-label="Grafik suhu kandang"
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
              {series.axes.map((ax) => (
                <span key={ax}>{ax}</span>
              ))}
            </div>
          </div>

          {/* 3 Simple Reference Pills */}
          <div className="flex flex-col gap-2">
            {[
              { label: "Rata-rata kandang", val: series.avgTemp },
              {
                label: "Batas nyaman atas",
                val: `${std.maxTempC.toFixed(1).replace(".", ",")} °C`,
              },
              {
                label: "Batas nyaman bawah",
                val: `${std.minTempC.toFixed(1).replace(".", ",")} °C`,
              },
            ].map((r) => (
              <div
                key={r.label}
                className="h-11 px-4 rounded-[14px] bg-white/7 flex items-center justify-between text-[13px]"
              >
                <span className="text-[#DCEADF]">{r.label}</span>
                <span className="text-[#6EE7B7] font-bold">{r.val}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Fairm Pill Bar Humidity + Simple Ammonia Card */}
        <div className="flex flex-col gap-6 justify-between">
          <section className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-7 shadow-[0_10px_30px_-14px_rgba(24,34,29,0.05)] flex flex-col justify-between gap-5 flex-1">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-full bg-[var(--hijau-50)] text-[var(--text-brand)] flex items-center justify-center">
                <Droplets className="size-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
                  Kelembapan Kandang
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  Puncak hari ini 86% (cukup lembap)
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
                    key={bar.label}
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
                    <div className="w-full max-w-[42px] bg-[#F2F5F1] group-hover:bg-[#E6ECE4] rounded-full h-28 flex items-end overflow-hidden p-0.5 transition-colors duration-200">
                      <div
                        style={{ height: `${bar.pct}%` }}
                        className={`w-full rounded-full transition-colors duration-200 ${
                          isHighlighted
                            ? "bg-gradient-to-b from-[#4E8A68] to-[#1D4A36]"
                            : "bg-[#D3D9D2] group-hover:bg-[#B8C4B9]"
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

          {/* Simple Ammonia Card */}
          <section className="rounded-[24px] bg-[var(--sekam-100)]/75 border border-[var(--sekam-400)]/35 p-6 flex items-start gap-4">
            <div className="size-12 rounded-full bg-white text-[var(--sekam-700)] flex items-center justify-center shrink-0">
              <Wind className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="font-display font-bold text-[17px] text-[var(--text-primary)]">
                {series.ammoniaSummary}
              </h3>
              <p className="text-[13px] leading-5 text-[var(--text-secondary)]">
                Periksa sekam yang basah di bawah tempat minum dan bantu dengan
                sirkulasi udara.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Simple 3-Day Weather Strip */}
      <section className="rounded-[var(--radius-2xl)] bg-white border border-[var(--border-subtle)] p-6 sm:p-7 shadow-[0_10px_30px_-14px_rgba(24,34,29,0.05)] flex flex-col gap-4">
        <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)]">
          Prakiraan Cuaca 3 Hari
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {forecastDays.map((d) => (
            <div
              key={d.dayLabel}
              className="rounded-[20px] bg-[#F5F7F4] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-11 rounded-full bg-white text-[var(--text-brand)] flex items-center justify-center shrink-0">
                  <CloudSun className="size-5" />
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
