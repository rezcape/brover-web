"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  CircleCheck,
  Lightbulb,
  Maximize2,
  Pause,
  Play,
  Power,
  Radio,
  ShieldCheck,
  Thermometer,
  TriangleAlert,
  Wind,
  X,
} from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { getDemoClipForZone } from "@/lib/brover-ai";
import {
  getBarnZoneTelemetry,
  type SensorKey,
  useBroverStore,
} from "@/lib/store";

const ROVER_SENSOR_ROWS: {
  key: SensorKey;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "fecalCamera", label: "Kamera RGB Feses 45°", Icon: Camera },
  { key: "tempHumidity", label: "Sensor Suhu & Lembap", Icon: Thermometer },
  { key: "ammoniaGas", label: "Sensor Gas Amonia", Icon: Wind },
  { key: "floodLed", label: "Lampu LED 5000K", Icon: Lightbulb },
];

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
    findings,
    sensors,
    toggleSensor,
    setAllSensors,
    offlineQueueCount,
    completeRoverSync,
    toggleSanitationStep,
  } = useBroverStore();

  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [tab, setTab] = useState<"control" | "sync" | "sanitation">(initialTab);
  const ledOn = sensors.floodLed;
  const activeSensorCount = Object.values(sensors).filter(Boolean).length;
  const allSensorsOn = activeSensorCount === ROVER_SENSOR_ROWS.length;
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [syncProgress, setSyncProgress] = useState(12);
  const [syncing, setSyncing] = useState(false);
  const [syncInterrupted, setSyncInterrupted] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      const reduced = mq.matches;
      setPrefersReducedMotion(reduced);
      if (reduced && videoRef.current) {
        videoRef.current.pause();
        setIsVideoPlaying(false);
      }
    };
    syncMotion();
    mq.addEventListener?.("change", syncMotion);
    return () => mq.removeEventListener?.("change", syncMotion);
  }, []);

  const togglePreviewPlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid
        .play()
        .then(() => setIsVideoPlaying(true))
        .catch(() => setIsVideoPlaying(false));
    } else {
      vid.pause();
      setIsVideoPlaying(false);
    }
  };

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

  const pendingCount = findings.filter(
    (f) => f.barnId === activeBarn.id && f.bucket === "perlu-dicek"
  ).length;

  const barnZones = getBarnZoneTelemetry(activeBarn).flat();
  const priorityZone =
    barnZones.find((z) => z.status === "Bahaya") ??
    barnZones.find((z) => z.status === "Waspada") ??
    barnZones[0];
  const cameraZoneCode = priorityZone?.code ?? "A";
  const demoClip = getDemoClipForZone(cameraZoneCode);
  const leadSpot = demoClip.spots[0];

  const reticleStroke =
    leadSpot?.severity === "Bahaya"
      ? "border-[#F87171] bg-[#C2352B]/15"
      : leadSpot?.severity === "Waspada"
        ? "border-[#F59E0B] bg-[#C98A0B]/15"
        : "border-[#34D399] bg-[#2E7D4F]/15";

  const reticleTagBg =
    leadSpot?.severity === "Bahaya"
      ? "bg-[#991B1B]"
      : leadSpot?.severity === "Waspada"
        ? "bg-[#92400E]"
        : "bg-[#166534]";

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
        className="w-full max-w-[480px] max-h-[90dvh] overflow-y-auto bg-[var(--bg-surface)] rounded-t-[var(--radius-2xl)] lg:rounded-[var(--radius-2xl)] border border-[var(--border-subtle)] elevation-overlay p-5 sm:p-6 flex flex-col gap-5 animate-modal"
      >
        <div className="lg:hidden w-10 h-1.5 rounded-full bg-[var(--bg-strong)] mx-auto -mt-1 shrink-0" />

        {/* Clean Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-11 rounded-full bg-[var(--hijau-900)] text-white flex items-center justify-center shrink-0">
              <Radio className="size-5 text-[#6EE7B7]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-[19px] text-[var(--text-primary)] truncate">
                Rover Kandang
              </h2>
              <p className="text-[12px] text-[var(--text-secondary)] truncate">
                {activeBarn.name} · Baterai {activeBarn.deviceBattery ?? 84}%
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="size-11 rounded-full hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] transition-colors duration-200 cursor-pointer focus-ring-brand shrink-0"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {/* 3 Clean Pills (44px touch target) */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--surface-tint)]">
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
                  ? "bg-[var(--bg-surface)] text-[var(--text-brand)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "control" && (
          <div className="flex flex-col gap-3.5">
            {/* Real Looping RGB Barn Video Preview + Fecal Target Reticle */}
            <div className="relative rounded-[20px] overflow-hidden bg-[#0E1712] border border-[var(--border-subtle)] aspect-video w-full select-none">
              <video
                ref={videoRef}
                key={priorityZone?.demoVideoSrc ?? demoClip.videoSrc}
                src={priorityZone?.demoVideoSrc ?? demoClip.videoSrc}
                poster={demoClip.posterSrc}
                autoPlay={!prefersReducedMotion}
                muted
                loop
                playsInline
                preload="metadata"
                onPlay={() => setIsVideoPlaying(true)}
                onPause={() => setIsVideoPlaying(false)}
                aria-label={`Pratinjau video kamera RGB 45 derajat lantai Zona ${cameraZoneCode}`}
                className={`w-full h-full object-cover transition-[filter] duration-300 ${
                  ledOn
                    ? "brightness-105 contrast-105 saturate-100"
                    : "brightness-[0.58] contrast-95 saturate-75"
                }`}
              />

              {/* Dim warm barn overlay when LED 5000K is turned off */}
              {!ledOn && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#121A14]/35 pointer-events-none"
                />
              )}

              {/* Subtle top/bottom HUD scrims for WCAG AA legibility */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#0E1712]/80 to-transparent pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0E1712]/88 to-transparent pointer-events-none"
              />

              {/* Clean Fecal Target Reticle */}
              {leadSpot && (
                <div
                  aria-hidden="true"
                  className={`absolute border-2 rounded-[6px] pointer-events-none transition-all duration-200 ${reticleStroke}`}
                  style={{
                    left: `${leadSpot.xPct}%`,
                    top: `${leadSpot.yPct}%`,
                    width: `${leadSpot.wPct}%`,
                    height: `${leadSpot.hPct}%`,
                  }}
                >
                  <span
                    className={`absolute -top-5 ${
                      leadSpot.xPct > 55 ? "right-0" : "left-0"
                    } px-1.5 py-0.5 rounded-[4px] text-white text-[10px] leading-none font-bold whitespace-nowrap shadow-xs ${reticleTagBg}`}
                  >
                    {leadSpot.label} {Math.round(leadSpot.confidence * 100)}%
                  </span>
                </div>
              )}

              {/* Top HUD Meta */}
              <div className="absolute inset-x-3 top-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-white">
                <span className="px-2 py-0.5 rounded-full bg-[#0E1712]/80 backdrop-blur-xs truncate">
                  Kamera RGB 45° · Zona {cameraZoneCode}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full backdrop-blur-xs shrink-0 ${
                    ledOn
                      ? "bg-[#F3E9DB] text-[#5C3D18]"
                      : "bg-[#0E1712]/80 text-white/85"
                  }`}
                >
                  {ledOn ? "LED 5000K" : "LED Mati"}
                </span>
              </div>

              {/* Bottom HUD Meta + Accessible Play/Pause Control */}
              <div className="absolute inset-x-3 bottom-2 flex items-center justify-between gap-2 text-[11px] text-[#EEF5EF]">
                <span className="truncate">
                  {priorityZone?.fecalStatus ?? "Feses Normal"} · Auto-Stop &lt; 15 cm
                </span>
                <button
                  type="button"
                  onClick={togglePreviewPlay}
                  aria-label={
                    isVideoPlaying
                      ? "Jeda pratinjau video Rover"
                      : "Putar pratinjau video Rover"
                  }
                  aria-pressed={!isVideoPlaying}
                  className="size-11 sm:size-9 rounded-full bg-[#0E1712]/85 hover:bg-[#1C3327] border border-white/25 text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-ring-on-dark"
                >
                  {isVideoPlaying ? (
                    <Pause className="size-4" aria-hidden="true" />
                  ) : (
                    <Play className="size-4 translate-x-[0.5px]" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Status Sensor Rover Grid (Remote Web ON/OFF Control) */}
            <div className="rounded-[18px] bg-[var(--surface-tint)] border border-[var(--border-subtle)] p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[var(--text-primary)]">
                  Status Sensor ({activeSensorCount}/4 Nyala)
                </span>
                <button
                  type="button"
                  onClick={() => setAllSensors(!allSensorsOn)}
                  className="min-h-9 px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-brand)] inline-flex items-center gap-1 cursor-pointer focus-ring-brand"
                >
                  <Power className="size-3" aria-hidden="true" />
                  <span>{allSensorsOn ? "Matikan Semua" : "Nyalakan Semua"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ROVER_SENSOR_ROWS.map(({ key, label, Icon }) => {
                  const isOn = sensors[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      onClick={() => toggleSensor(key)}
                      className={`h-11 px-3 rounded-[12px] border flex items-center justify-between gap-2 text-[12px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                        isOn
                          ? "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)]"
                          : "bg-[var(--bg-surface)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Icon
                          className={`size-3.5 shrink-0 ${
                            isOn
                              ? "text-[var(--text-brand)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{label}</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          isOn
                            ? "bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)]"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {isOn ? "Nyala" : "Mati"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Link
              href={`/inspeksi?zona=${cameraZoneCode}`}
              onClick={onClose}
              className="h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 w-full transition-colors duration-200 focus-ring-brand"
            >
              <Maximize2 className="size-[17px]" aria-hidden="true" />
              <span>Buka Konsol Video RGB</span>
            </Link>

            <p className="text-[11px] leading-4 text-[var(--text-secondary)] text-center">
              Sumber klip: {demoClip.videoAttribution}. Untuk pemeriksaan
              langsung, pilih tab Kamera HP (RGB) atau Rover Wi-Fi Lokal di
              konsol.
            </p>
          </div>
        )}

        {tab === "sync" && (
          <div className="flex flex-col gap-4">
            {offlineQueueCount > 0 && (
              <div className="rounded-[16px] bg-[var(--status-waspada-bg)] border border-[var(--status-waspada-solid)]/40 px-4 py-3 flex items-start gap-2.5 text-[13px] leading-5 text-[var(--status-waspada-fg)]">
                <TriangleAlert
                  className="size-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p>
                  <strong>{offlineQueueCount} data antrean offline</strong>{" "}
                  tersimpan di memori HP dan siap disinkronkan saat koneksi
                  aktif.
                </p>
              </div>
            )}

            {syncInterrupted ? (
              <div className="rounded-[18px] bg-[var(--status-bahaya-bg)] border border-[var(--status-bahaya-solid)]/40 p-4 flex flex-col gap-3">
                <p className="text-[15px] font-bold text-[var(--status-bahaya-fg)]">
                  Koneksi Rover terputus di titik 7 dari 12
                </p>
                <p className="text-[13px] leading-5 text-[var(--text-primary)]">
                  Data titik 1-7 sudah aman di HP. Dekatkan HP ke Rover lalu
                  ketuk <strong>Lanjutkan</strong>, titik yang sudah masuk tidak
                  diulang.
                </p>
                <div className="h-2.5 w-full rounded-full bg-[var(--status-bahaya-solid)]/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--status-waspada-solid)]"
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
                    Lanjutkan (8-12)
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-[18px] bg-[var(--surface-tint)] border border-[var(--border-subtle)] p-4 flex flex-col gap-3">
                  <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {syncing
                      ? "Menyalin hasil keliling ke HP..."
                      : offlineQueueCount > 0
                        ? `Siap mengirim ${offlineQueueCount} antrean offline dan data titik keliling`
                        : "Semua rekaman RGB sudah masuk ke HP"}
                  </p>
                  <div className="h-2.5 w-full rounded-full bg-[var(--bg-strong)] overflow-hidden">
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
                      className="min-h-11 px-3 rounded-full text-[12px] font-semibold text-[var(--text-brand)] hover:bg-[var(--surface-tint-brand)] hover:underline transition-colors duration-200 cursor-pointer focus-ring-brand shrink-0"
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
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--status-aman-fg)]">
                <CircleCheck className="size-4 shrink-0" aria-hidden="true" />{" "}
                Data keliling tersimpan
              </span>
              <Badge variant={completedCount === 3 ? "Default" : "Sekam"}>
                {completedCount}/3 selesai
              </Badge>
            </div>

            <div className="rounded-[18px] bg-[var(--surface-tint)] border border-[var(--border-subtle)] p-4 flex flex-col gap-2.5">
              <p className="text-[14px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
                <ShieldCheck
                  className="size-4 text-[var(--text-brand)] shrink-0"
                  aria-hidden="true"
                />
                Bersihkan roda sebelum disimpan
              </p>

              {(
                [
                  { key: "brushedLitter", label: "Sikat sisa sekam di roda" },
                  {
                    key: "sprayedDisinfectant",
                    label: "Semprot cairan disinfektan",
                  },
                  {
                    key: "driedBeforeDock",
                    label: "Keringkan sebelum masuk dock",
                  },
                ] as const
              ).map((item) => {
                const checked = sanitation[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleSanitationStep(item.key)}
                    className="h-11 px-3.5 rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-left flex items-center gap-3 cursor-pointer focus-ring-brand"
                  >
                    <span
                      className={`size-5 rounded-[6px] flex items-center justify-center shrink-0 border ${
                        checked
                          ? "bg-[var(--bg-brand)] border-[var(--bg-brand)] text-white"
                          : "border-[var(--border-strong)]"
                      }`}
                    >
                      {checked && (
                        <Check className="size-3.5" aria-hidden="true" />
                      )}
                    </span>
                    <span className="text-[13px] font-medium text-[var(--text-primary)]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <Link
              href="/temuan"
              onClick={onClose}
              className="h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 w-full transition-colors duration-200 focus-ring-brand"
            >
              <Camera className="size-[18px]" aria-hidden="true" />
              <span>
                {pendingCount > 0
                  ? `Lihat ${pendingCount} Temuan`
                  : "Buka Catatan Temuan"}
              </span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
