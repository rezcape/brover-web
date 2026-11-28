"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  CircleCheck,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Thermometer,
  UserCheck,
  Video,
  X,
  ZoomIn,
} from "lucide-react";
import { Illustration } from "@/components/brand/Illustration";
import { Button, InputField, StatusBadge } from "@/components/ui/primitives";
import {
  type BoundingBox,
  type CaptureSourceMode,
} from "@/lib/brover-ai";
import {
  type BroilerStrain,
  type FindingBucket,
  type FindingItem,
  getCycleDayFromDoc,
  useBroverStore,
} from "@/lib/store";

const CAPTURE_SOURCE_LABELS: Record<CaptureSourceMode, string> = {
  "video-kandang": "Video RGB Kandang",
  "kamera-perangkat": "Kamera Perangkat (RGB)",
  "edge-rover": "Edge Rover Lokal (RGB)",
};

function formatVideoSec(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const mins = Math.floor(whole / 60);
  const rem = whole % 60;
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

const VIEW_MODES = [
  { id: 0, shortLabel: "#1 Penuh", caption: "Tampilan penuh 16:9" },
  { id: 1, shortLabel: "#2 Fokus Titik", caption: "Perbesaran area deteksi utama" },
  { id: 2, shortLabel: "#3 Kontras LED", caption: "Penguatan kontras LED 5000K" },
] as const;

function getBoxVisualTone(severity: BoundingBox["severity"]) {
  if (severity === "Bahaya") {
    return {
      border: "border-[#F87171]",
      corner: "border-[#FCA5A5]",
      badge: "bg-[#121D17]/90 text-[#FECACA] border-[#F87171]/70",
      chip: "bg-[#3F1614] text-[#FCA5A5] border-[#F87171]/40",
    };
  }
  if (severity === "Waspada") {
    return {
      border: "border-[#FBBF24]",
      corner: "border-[#FDE68A]",
      badge: "bg-[#121D17]/90 text-[#FDE68A] border-[#FBBF24]/70",
      chip: "bg-[#3B2A07] text-[#FDE68A] border-[#FBBF24]/40",
    };
  }
  return {
    border: "border-[#34D399]",
    corner: "border-[#6EE7B7]",
    badge: "bg-[#121D17]/90 text-[#A7F3D0] border-[#34D399]/70",
    chip: "bg-[#153725] text-[#86EFAC] border-[#34D399]/40",
  };
}

/* ============================================================================
 * RGB VIDEO + ZOOMED CROP AI EVIDENCE VIEWER (Real barn video + Calibrated YOLO boxes)
 * ============================================================================ */
function FindingVisualFrame({
  finding,
  photoIdx,
  onChangePhoto,
}: {
  finding: FindingItem;
  photoIdx: number;
  onChangePhoto: (idx: number) => void;
}) {
  const aiMeta = finding.aiMeta;
  const hasVideo = Boolean(aiMeta.videoSrc);
  const targetSec = aiMeta.videoTimestampSec ?? 0;

  const [mediaMode, setMediaMode] = useState<"video" | "crop">(
    hasVideo ? "video" : "crop"
  );
  const [showBoxes, setShowBoxes] = useState(true);
  const [explainMode, setExplainMode] = useState<"ringkas" | "detail">(
    "ringkas"
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setMediaMode(hasVideo ? "video" : "crop");
  }, [finding.id, hasVideo]);

  useEffect(() => {
    if (mediaMode !== "video" || !hasVideo) return;
    const mq =
      typeof window !== "undefined"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const prefersReduced = Boolean(mq?.matches);
    setReducedMotion(prefersReduced);

    const video = videoRef.current;
    if (!video) return;

    if (video.readyState >= 1 && targetSec > 0) {
      try {
        video.currentTime = targetSec;
      } catch {
        // Ignore seek timing race before metadata settles
      }
    }

    if (prefersReduced) {
      video.pause();
      setIsPlaying(false);
    } else {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [mediaMode, hasVideo, aiMeta.videoSrc, targetSec]);

  const handleVideoLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    if (targetSec > 0 && Number.isFinite(video.duration)) {
      video.currentTime = Math.min(targetSec, Math.max(0, video.duration - 0.5));
    }
    if (reducedMotion) {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleTogglePlay = () => {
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

  const handleJumpToMoment = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = targetSec;
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  };

  const boxes = aiMeta.boxes;
  const primaryBox =
    boxes.find((b) => b.severity === "Bahaya") ??
    boxes.find((b) => b.severity === "Waspada") ??
    boxes[0] ??
    null;

  const visibleBoxes = useMemo(() => {
    if (!showBoxes) return [];
    if (explainMode === "detail") return boxes;
    const priority = boxes.filter((b) => b.severity !== "Aman");
    return priority.length > 0 ? priority.slice(0, 2) : boxes.slice(0, 1);
  }, [boxes, explainMode, showBoxes]);

  const zoomOriginX = primaryBox
    ? Math.min(82, Math.max(18, primaryBox.xPct + primaryBox.wPct / 2))
    : 50;
  const zoomOriginY = primaryBox
    ? Math.min(82, Math.max(18, primaryBox.yPct + primaryBox.hPct / 2))
    : 50;

  const activeView = VIEW_MODES[photoIdx] ?? VIEW_MODES[0];

  const transformStyle: React.CSSProperties =
    photoIdx === 1
      ? {
          transform: "scale(1.62)",
          transformOrigin: `${zoomOriginX}% ${zoomOriginY}%`,
          filter: "contrast(1.06)",
        }
      : photoIdx === 2
        ? {
            transform: "scale(1.12)",
            transformOrigin: `${zoomOriginX}% ${zoomOriginY}%`,
            filter: "contrast(1.28) brightness(1.08) saturate(1.18)",
          }
        : {
            transform: "scale(1)",
            transformOrigin: "50% 50%",
          };

  const captureSourceLabel =
    CAPTURE_SOURCE_LABELS[aiMeta.captureSource] ?? "Video RGB Kandang";

  const activeMediaIsVideo = mediaMode === "video" && hasVideo;

  return (
    <div className="rounded-[22px] overflow-hidden bg-[#0E1712] border border-[#24372D] text-white flex flex-col">
      {/* Viewer Header Bar: Capture Source + Video/Crop Switcher + Kotak AI + Detail AI */}
      <div className="px-3.5 sm:px-4 py-2.5 bg-[#121F18] border-b border-[#22352A] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1C3327] border border-[#2E4F3D] text-[11px] font-semibold text-[#A7F3D0]">
            <Camera className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{captureSourceLabel}</span>
          </span>
          <span className="text-[12px] font-medium text-[#CFE2D4]">
            Zona {finding.zone} · {finding.time}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* 2-Pill Media Switcher: Video Kandang vs Zoom Feses RGB */}
          {hasVideo && (
            <div
              role="group"
              aria-label="Pilih tampilan video kandang atau zoom feses RGB"
              className="inline-flex items-center gap-1 p-1 rounded-full bg-[#0A120E] border border-[#24372D]"
            >
              <button
                type="button"
                aria-pressed={activeMediaIsVideo}
                onClick={() => setMediaMode("video")}
                className={`min-h-11 sm:min-h-9 px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-ring-on-dark ${
                  activeMediaIsVideo
                    ? "bg-pure-white text-[#122019]"
                    : "text-[#CFE2D4] hover:text-white"
                }`}
              >
                <Video className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Video Kandang</span>
              </button>
              <button
                type="button"
                aria-pressed={!activeMediaIsVideo}
                onClick={() => setMediaMode("crop")}
                className={`min-h-11 sm:min-h-9 px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-ring-on-dark ${
                  !activeMediaIsVideo
                    ? "bg-pure-white text-[#122019]"
                    : "text-[#CFE2D4] hover:text-white"
                }`}
              >
                <ZoomIn className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Zoom Feses RGB</span>
              </button>
            </div>
          )}

          {/* Toggle Kotak AI */}
          <button
            type="button"
            aria-pressed={showBoxes}
            onClick={() => setShowBoxes((prev) => !prev)}
            className={`min-h-11 sm:min-h-9 px-3 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-ring-on-dark ${
              showBoxes
                ? "bg-[#1C3327] border-[#34D399]/60 text-[#A7F3D0]"
                : "bg-[#0A120E] border-[#24372D] text-[#CFE2D4] hover:text-white"
            }`}
          >
            {showBoxes ? (
              <Eye className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <EyeOff className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>Kotak AI</span>
          </button>

          {/* Toggle Detail AI & Dokter Hewan */}
          <button
            type="button"
            aria-pressed={explainMode === "detail"}
            onClick={() =>
              setExplainMode((prev) =>
                prev === "detail" ? "ringkas" : "detail"
              )
            }
            className={`min-h-11 sm:min-h-9 px-3 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-ring-on-dark ${
              explainMode === "detail"
                ? "bg-[#6EE7B7] border-[#6EE7B7] text-[#0E1712]"
                : "bg-[#0A120E] border-[#24372D] text-[#CFE2D4] hover:text-white"
            }`}
          >
            <Cpu className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Detail AI</span>
          </button>
        </div>
      </div>

      {/* 16:9 Media Viewport: Looping RGB Barn Video OR Close-Up RGB Crop */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0A120E] select-none">
        {activeMediaIsVideo ? (
          <div className="relative w-full h-full">
            <video
              ref={videoRef}
              src={aiMeta.videoSrc ?? undefined}
              poster={aiMeta.imageSrc}
              autoPlay={!reducedMotion}
              muted
              loop
              playsInline
              preload="metadata"
              onLoadedMetadata={handleVideoLoadedMetadata}
              aria-label={`Rekaman video kandang RGB Zona ${finding.zone}`}
              className="w-full h-full object-cover block"
            />

            {/* Detection Reticle + YOLO Bounding Boxes Over Live Video */}
            {showBoxes && (
              <div className="absolute inset-0 pointer-events-none">
                {primaryBox && (
                  <div
                    style={{
                      left: `${primaryBox.xPct + primaryBox.wPct / 2}%`,
                      top: `${primaryBox.yPct + primaryBox.hPct / 2}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                  >
                    <span
                      className={`absolute size-12 rounded-full border-2 animate-pulse-ring ${
                        primaryBox.severity === "Bahaya"
                          ? "border-[#F87171]/75"
                          : primaryBox.severity === "Waspada"
                            ? "border-[#FBBF24]/75"
                            : "border-[#34D399]/75"
                      }`}
                    />
                    <span
                      className={`size-2.5 rounded-full shadow-xs ${
                        primaryBox.severity === "Bahaya"
                          ? "bg-[#F87171]"
                          : primaryBox.severity === "Waspada"
                            ? "bg-[#FBBF24]"
                            : "bg-[#34D399]"
                      }`}
                    />
                  </div>
                )}

                {visibleBoxes.map((box) => {
                  const tone = getBoxVisualTone(box.severity);
                  const confPct = Math.round(box.confidence * 100);
                  const labelBelow = box.yPct < 14;
                  return (
                    <div
                      key={box.id}
                      style={{
                        left: `${box.xPct}%`,
                        top: `${box.yPct}%`,
                        width: `${box.wPct}%`,
                        height: `${box.hPct}%`,
                      }}
                      className={`absolute rounded-[6px] border ${
                        explainMode === "detail"
                          ? `border-2 ${tone.border}`
                          : `border border-dashed ${tone.border}/85`
                      }`}
                    >
                      <span
                        className={`absolute -top-0.5 -left-0.5 size-3 border-t-2 border-l-2 rounded-tl-[4px] ${tone.corner}`}
                      />
                      <span
                        className={`absolute -top-0.5 -right-0.5 size-3 border-t-2 border-r-2 rounded-tr-[4px] ${tone.corner}`}
                      />
                      <span
                        className={`absolute -bottom-0.5 -left-0.5 size-3 border-b-2 border-l-2 rounded-bl-[4px] ${tone.corner}`}
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 size-3 border-b-2 border-r-2 rounded-br-[4px] ${tone.corner}`}
                      />

                      <div
                        className={`absolute ${
                          box.xPct > 55 ? "right-0" : "left-0"
                        } ${
                          labelBelow ? "top-full mt-1" : "bottom-full mb-1"
                        } inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold leading-4 whitespace-nowrap shadow-sm ${
                          tone.badge
                        }`}
                      >
                        <span>{box.label}</span>
                        {explainMode === "detail" && (
                          <span className="font-mono font-bold">
                            {confPct}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div
            style={transformStyle}
            className="relative w-full h-full transition-transform duration-300 ease-out"
          >
            <img
              src={aiMeta.imageSrc}
              alt={aiMeta.imageAlt}
              width={1280}
              height={720}
              className="w-full h-full object-cover block"
            />

            {/* Subtle LED 5000K Inspection Tint when Mode #3 Kontras LED is selected */}
            {photoIdx === 2 && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-[#0E1712]/25 via-transparent to-[#F8FAFC]/15 mix-blend-overlay"
              />
            )}

            {/* Crisp Vector YOLO Bounding Boxes */}
            {showBoxes && (
              <div className="absolute inset-0 pointer-events-none">
                {visibleBoxes.map((box) => {
                  const tone = getBoxVisualTone(box.severity);
                  const confPct = Math.round(box.confidence * 100);
                  const labelBelow = box.yPct < 14;
                  return (
                    <div
                      key={box.id}
                      style={{
                        left: `${box.xPct}%`,
                        top: `${box.yPct}%`,
                        width: `${box.wPct}%`,
                        height: `${box.hPct}%`,
                      }}
                      className={`absolute rounded-[6px] border ${
                        explainMode === "detail"
                          ? `border-2 ${tone.border}`
                          : `border border-dashed ${tone.border}/85`
                      }`}
                    >
                      {/* Crisp Corner Brackets */}
                      <span
                        className={`absolute -top-0.5 -left-0.5 size-3 border-t-2 border-l-2 rounded-tl-[4px] ${tone.corner}`}
                      />
                      <span
                        className={`absolute -top-0.5 -right-0.5 size-3 border-t-2 border-r-2 rounded-tr-[4px] ${tone.corner}`}
                      />
                      <span
                        className={`absolute -bottom-0.5 -left-0.5 size-3 border-b-2 border-l-2 rounded-bl-[4px] ${tone.corner}`}
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 size-3 border-b-2 border-r-2 rounded-br-[4px] ${tone.corner}`}
                      />

                      {/* Dark-Scrim Box Label Badge */}
                      <div
                        className={`absolute ${
                          box.xPct > 55 ? "right-0" : "left-0"
                        } ${
                          labelBelow ? "top-full mt-1" : "bottom-full mb-1"
                        } inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold leading-4 whitespace-nowrap shadow-sm ${
                          tone.badge
                        }`}
                      >
                        <span>{box.label}</span>
                        {explainMode === "detail" && (
                          <span className="font-mono font-bold">
                            {confPct}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mode-Specific Controls Strip (Below Viewport so 390px Mobile Never Obscures Video/Boxes) */}
      <div className="px-3.5 sm:px-4 py-3 bg-[#121F18] border-t border-[#22352A] flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-[11px] font-semibold text-[#6EE7B7]">
            {activeMediaIsVideo
              ? `Momen deteksi di detik ${formatVideoSec(targetSec)}`
              : activeView.caption}
          </span>
          <span className="text-[11px] text-[#DCEADF]">
            {aiMeta.frameConsensus} · {aiMeta.cameraAngleLabel} ·{" "}
            {aiMeta.led5000kOn ? "LED 5000K aktif" : "Cahaya kandang"}
          </span>
        </div>

        {activeMediaIsVideo ? (
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {aiMeta.videoTimestampSec != null && (
              <button
                type="button"
                onClick={handleJumpToMoment}
                className="min-h-11 sm:min-h-9 px-3 rounded-full bg-[#0E1712] hover:bg-[#1C3327] border border-white/20 text-[#EEF5EF] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-ring-on-dark"
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Detik {formatVideoSec(targetSec)}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? "Jeda video" : "Putar video"}
              aria-pressed={!isPlaying}
              className="min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 px-3.5 rounded-full bg-pure-white text-[#122019] text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-ring-on-dark"
            >
              {isPlaying ? (
                <>
                  <Pause className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Jeda</span>
                </>
              ) : (
                <>
                  <Play className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Putar</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div
            role="group"
            aria-label="Mode inspeksi foto bukti"
            className="inline-flex flex-wrap items-center gap-1 bg-[#0E1712] border border-white/15 p-1 rounded-full"
          >
            {VIEW_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                aria-pressed={photoIdx === mode.id}
                onClick={() => onChangePhoto(mode.id)}
                className={`min-h-11 sm:min-h-9 px-3 rounded-full text-[12px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-on-dark ${
                  photoIdx === mode.id
                    ? "bg-pure-white text-[#122019]"
                    : "text-[#DCEADF] hover:text-white"
                }`}
              >
                {mode.shortLabel}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Honest Public Dataset Attribution Strip */}
      {aiMeta.videoAttribution && (
        <div className="px-3.5 sm:px-4 py-2 bg-[#0E1712] border-t border-[#22352A] flex flex-wrap items-center justify-between gap-2 text-[11px] leading-4 text-[#CFE2D4]">
          <span>
            <strong className="text-[#6EE7B7] font-semibold">
              Sumber video publik:
            </strong>{" "}
            {aiMeta.videoAttribution}
          </span>
          <span className="text-[#B2C5B8]">{aiMeta.cameraAngleLabel}</span>
        </div>
      )}

      {/* Explainability Panel (Visible in Detail AI mode) */}
      {explainMode === "detail" && (
        <div className="px-4 py-3.5 bg-[#121F18] border-t border-[#22352A] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-bold text-[#6EE7B7] inline-flex items-center gap-1.5">
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>Lapisan Jelaskan AI (Verifikasi Dokter Hewan)</span>
            </p>
            <span className="text-[11px] text-[#B2C5B8] font-mono">
              {aiMeta.modelName}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
            <div className="rounded-[12px] bg-[#0E1712] border border-[#24372D] px-3 py-2">
              <p className="text-[11px] text-[#B2C5B8]">Konsensus Frame</p>
              <p className="font-bold text-white mt-0.5">
                {aiMeta.frameConsensus}
              </p>
            </div>
            <div className="rounded-[12px] bg-[#0E1712] border border-[#24372D] px-3 py-2">
              <p className="text-[11px] text-[#B2C5B8]">Iluminasi Kamera</p>
              <p className="font-bold text-white mt-0.5">
                {aiMeta.led5000kOn ? "LED 5000K Aktif" : "LED 5000K Mati"}
              </p>
            </div>
            <div className="rounded-[12px] bg-[#0E1712] border border-[#24372D] px-3 py-2">
              <p className="text-[11px] text-[#B2C5B8]">Posisi Kamera</p>
              <p className="font-bold text-white mt-0.5">
                {aiMeta.cameraAngleLabel}
              </p>
            </div>
            <div className="rounded-[12px] bg-[#0E1712] border border-[#24372D] px-3 py-2">
              <p className="text-[11px] text-[#B2C5B8]">Sumber Tangkapan</p>
              <p className="font-bold text-white mt-0.5 truncate">
                {captureSourceLabel}
              </p>
            </div>
          </div>

          {boxes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {boxes.map((box) => {
                const tone = getBoxVisualTone(box.severity);
                return (
                  <span
                    key={box.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${tone.chip}`}
                  >
                    <span>{box.label}</span>
                    <span className="font-mono font-bold">
                      {Math.round(box.confidence * 100)}%
                    </span>
                    <span className="opacity-80 font-mono">
                      ({box.modelClass})
                    </span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * SEND TO VETERINARIAN MODAL / SHEET
 * ============================================================================ */
function SendToVetModal({
  open,
  finding,
  barnName,
  strain,
  cycleDay,
  birdCount,
  onClose,
  onReported,
}: {
  open: boolean;
  finding: FindingItem;
  barnName: string;
  strain: BroilerStrain;
  cycleDay: number;
  birdCount: number;
  onClose: () => void;
  onReported?: () => void;
}) {
  const { vetContact, saveVetContact } = useBroverStore();
  const [editingContact, setEditingContact] = useState(!vetContact);
  const [vetName, setVetName] = useState(vetContact?.name ?? "");
  const [vetWa, setVetWa] = useState(vetContact?.whatsapp ?? "");
  const [contactError, setContactError] = useState("");
  const [copied, setCopied] = useState(false);

  const defaultMessage = useMemo(
    () =>
      `Selamat pagi, Dok. Di ${barnName} (strain ${strain}, hari ke-${cycleDay}, ${birdCount.toLocaleString(
        "id-ID"
      )} ekor) ditemukan ${finding.title.toLowerCase()} di Zona ${
        finding.zone
      } (${finding.shortMeta}, suhu ${finding.tempC
        .toFixed(1)
        .replace(".", ",")} °C, RH ${
        finding.humidityPct
      }%). Bukti kamera RGB feses: ${finding.aiMeta.frameConsensus} via ${
        finding.aiMeta.cameraAngleLabel
      } (${
        finding.aiMeta.modelName
      }). Area sekam dan ayam di sekitar titik temuan sedang kami periksa dan pisahkan bila diperlukan. Mohon arahannya untuk tindak lanjut, Dok.`,
    [barnName, strain, cycleDay, birdCount, finding]
  );

  const [message, setMessage] = useState(defaultMessage);

  useEffect(() => {
    setMessage(defaultMessage);
  }, [defaultMessage]);

  useEffect(() => {
    setEditingContact(!vetContact);
    if (vetContact) {
      setVetName(vetContact.name);
      setVetWa(vetContact.whatsapp);
    }
  }, [vetContact, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const normalizePhone = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) return `62${digits.slice(1)}`;
    if (digits.startsWith("62")) return digits;
    return `62${digits}`;
  };

  const handleOpenWhatsApp = () => {
    const cleanPhone = normalizePhone(vetWa);
    if (!vetName.trim() || cleanPhone.length < 10) {
      setEditingContact(true);
      setContactError("Isi nama dokter dan nomor WhatsApp aktif terlebih dahulu.");
      return;
    }

    setContactError("");
    saveVetContact({ name: vetName.trim(), whatsapp: cleanPhone });
    setEditingContact(false);
    onReported?.();

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      message
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
    onClose();
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kirim ke dokter hewan"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0E1712]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] max-h-[92vh] overflow-y-auto rounded-t-[var(--radius-2xl)] sm:rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-7 shadow-[0_24px_60px_-16px_rgba(18,32,25,0.35)] flex flex-col gap-5 animate-modal"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-[22px] leading-7 text-[var(--text-primary)]">
              Kirim ke Dokter Hewan
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Ringkasan dibuka di WhatsApp, kamu yang menekan kirim.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="size-11 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-strong)] flex items-center justify-center text-[var(--text-primary)] transition-colors duration-200 cursor-pointer focus-ring-brand"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Contact Block: First-time form OR compact saved pill */}
        {editingContact ? (
          <div className="rounded-[20px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <p className="text-[15px] font-bold text-[var(--text-primary)]">
                  {vetContact ? "Ubah kontak dokter hewan" : "Kontak dokter hewan"}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Isi sekali saja, otomatis tersimpan untuk kiriman berikutnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVetName("Dr. drh. Atin Supiyani, M.Si.");
                  setVetWa("081380002026");
                  setContactError("");
                }}
                className="min-h-11 px-3.5 rounded-full bg-[var(--bg-brand-subtle)] hover:bg-[var(--bg-brand-subtle-pressed)] text-[var(--text-brand)] text-[12px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand"
              >
                Isi Dokter Pendamping
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField
                label="Nama dokter"
                placeholder="Contoh: drh. Atin"
                value={vetName}
                onChange={(e) => setVetName(e.target.value)}
              />
              <InputField
                label="Nomor WhatsApp"
                type="tel"
                placeholder="0813 xxxx xxxx"
                value={vetWa}
                onChange={(e) => setVetWa(e.target.value)}
              />
            </div>

            {contactError && (
              <p
                role="alert"
                className="text-[12px] font-semibold text-[var(--status-bahaya-fg)]"
              >
                {contactError}
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-[18px] bg-[var(--bg-brand-subtle)] border border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-10 rounded-full bg-[var(--bg-surface)] text-[var(--text-brand)] flex items-center justify-center shrink-0">
                <UserCheck className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[var(--text-primary)] truncate">
                  {vetContact?.name}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  +{vetContact?.whatsapp}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingContact(true)}
              className="min-h-11 px-3 rounded-full text-[13px] font-semibold text-[var(--text-brand)] hover:bg-[var(--bg-surface)]/70 hover:underline transition-colors duration-200 cursor-pointer shrink-0 focus-ring-brand"
            >
              Ubah
            </button>
          </div>
        )}

        {/* Included summary chips */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
            Ringkasan yang disertakan
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              `${strain} · Hari ke-${cycleDay}`,
              finding.aiMeta.frameConsensus,
              finding.aiMeta.cameraAngleLabel,
              `${barnName} · Zona ${finding.zone}`,
            ].map((chip) => (
              <span
                key={chip}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[12px] font-medium text-[var(--text-primary)]"
              >
                <Check className="size-3.5 text-[var(--text-brand)]" />
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* Editable plain message */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="wa-vet-message"
              className="text-[14px] font-semibold text-[var(--text-primary)]"
            >
              Pesan untuk dokter
            </label>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="min-h-11 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text-brand)] hover:bg-[var(--bg-brand-subtle)] transition-colors duration-200 cursor-pointer focus-ring-brand"
            >
              <Copy className="size-3.5" />
              <span>{copied ? "Tersalin" : "Salin teks"}</span>
            </button>
          </div>
          <textarea
            id="wa-vet-message"
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-[16px] border border-[var(--border-input)] bg-[var(--bg-surface)] p-3.5 text-[14px] leading-6 text-[var(--text-primary)] focus:outline-none focus:border-2 focus:border-[var(--ring)]"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
          <Button type="button" variant="Ghost" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="Primary"
            leftIcon={<MessageCircle className="size-4" />}
            onClick={handleOpenWhatsApp}
          >
            Buka WhatsApp
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * MAIN TEMUAN VIEW (Responsive Master-Detail)
 * ============================================================================ */
function TemuanView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const zoneParam = searchParams.get("zona")?.toUpperCase() ?? null;

  const {
    barns,
    activeBarnId,
    findings,
    updateFinding,
    activeLearningCount,
  } = useBroverStore();
  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const [activeBucket, setActiveBucket] =
    useState<FindingBucket>("perlu-dicek");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [vetModalFinding, setVetModalFinding] = useState<FindingItem | null>(
    null
  );
  const [calibrationBanner, setCalibrationBanner] = useState<string | null>(
    null
  );

  // Filter strictly for the active barn so new barns never leak or mutate Kandang A findings
  const barnFindings = useMemo(
    () => findings.filter((f) => f.barnId === activeBarn?.id),
    [findings, activeBarn?.id]
  );

  // Zone-filtered findings
  const zoneFiltered = useMemo(() => {
    if (!zoneParam) return barnFindings;
    return barnFindings.filter((f) => f.zone === zoneParam);
  }, [barnFindings, zoneParam]);

  // Reset mobile detail & selected item whenever active barn changes
  useEffect(() => {
    setMobileShowDetail(false);
    setSelectedId(null);
  }, [activeBarnId]);

  // Auto-switch bucket if ?zona=F only has items in "dicatat"
  useEffect(() => {
    if (!zoneParam) return;
    const inCurrent = zoneFiltered.some((f) => f.bucket === activeBucket);
    if (!inCurrent && zoneFiltered.length > 0) {
      setActiveBucket(zoneFiltered[0].bucket);
    }
  }, [zoneParam, zoneFiltered, activeBucket]);

  const counts = useMemo(
    () => ({
      "perlu-dicek": zoneFiltered.filter((f) => f.bucket === "perlu-dicek")
        .length,
      dicatat: zoneFiltered.filter((f) => f.bucket === "dicatat").length,
      selesai: zoneFiltered.filter((f) => f.bucket === "selesai").length,
    }),
    [zoneFiltered]
  );

  const visibleList = useMemo(
    () => zoneFiltered.filter((f) => f.bucket === activeBucket),
    [zoneFiltered, activeBucket]
  );

  const selectedFinding = useMemo(
    () =>
      visibleList.find((f) => f.id === selectedId) ?? visibleList[0] ?? null,
    [visibleList, selectedId]
  );

  const showMobileDetail = mobileShowDetail && Boolean(selectedFinding);

  useEffect(() => {
    setPhotoIdx(0);
  }, [selectedFinding?.id]);

  if (!activeBarn) return null;

  const cycleDay = getCycleDayFromDoc(activeBarn.docEntryDate);

  const clearZoneFilter = () => {
    router.replace("/temuan");
  };

  const handleSelectCard = (item: FindingItem) => {
    setSelectedId(item.id);
    setMobileShowDetail(true);
  };

  const handleMarkChecked = (item: FindingItem) => {
    updateFinding(item.id, {
      bucket: "selesai",
      validation: item.validation === "belum" ? "akan-dicek" : item.validation,
    });
    setMobileShowDetail(false);
  };

  const handleMarkNormal = (item: FindingItem) => {
    updateFinding(item.id, {
      validation: "normal",
      bucket: "selesai",
    });
    setMobileShowDetail(false);
    setCalibrationBanner(
      `Temuan Zona ${item.zone} ("${item.title}") dicatat sebagai Terlihat Normal dan dipindahkan ke tab Selesai.`
    );
  };

  const handleReportVet = (item: FindingItem) => {
    setVetModalFinding(item);
  };

  // Empty state if barn has not synced yet and has no locally captured findings
  if (!activeBarn.hasSyncedData && barnFindings.length === 0) {
    return (
      <div className="max-w-[640px] mx-auto py-6">
        <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 sm:p-12 text-center flex flex-col items-center gap-4 shadow-[0_12px_32px_-16px_rgba(24,34,29,0.06)]">
          <Illustration variant="buku-kosong" className="w-44" />
          <h1 className="font-display font-bold text-[24px] text-[var(--text-primary)]">
            Belum ada catatan temuan
          </h1>
          <p className="text-[14px] leading-6 text-[var(--text-secondary)] max-w-[380px]">
            Jalankan inspeksi live atau sinkronkan Rover di Beranda terlebih
            dahulu untuk melihat bagian kandang yang perlu dicek hari ini.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/inspeksi"
              className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] active:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] leading-5 font-semibold transition-colors duration-200 select-none focus-ring-brand"
            >
              <Radio className="size-4 shrink-0" aria-hidden="true" />
              <span>Inspeksi Live Baru</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-[var(--text-primary)] text-[14px] leading-5 font-semibold transition-colors duration-200 select-none focus-ring-brand"
            >
              <span>Kembali ke Beranda</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 1. PAGE HEADER */}
      <div
        className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 px-1 ${
          showMobileDetail ? "hidden lg:flex" : "flex"
        }`}
      >
        <div>
          <p className="text-[13px] font-medium text-[var(--text-secondary)]">
            Keliling {activeBarn.lastSyncedAt ?? "07.42"} · {activeBarn.name} ·{" "}
            {activeBarn.strain}
          </p>
          <h1 className="font-display font-extrabold text-[28px] sm:text-[34px] leading-tight tracking-[-0.6px] text-[var(--text-primary)]">
            Temuan Kandang
          </h1>
        </div>

        {/* Zone filter chip + Live Inspection CTA (44px touch targets) */}
        <div className="flex items-center gap-2 flex-wrap">
          {zoneParam ? (
            <button
              type="button"
              onClick={clearZoneFilter}
              className="h-11 pl-4 pr-3 rounded-full bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 cursor-pointer shadow-xs focus-ring-brand"
            >
              <span>Zona {zoneParam}</span>
              <span className="size-5 rounded-full bg-white/20 flex items-center justify-center">
                <X className="size-3.5" />
              </span>
            </button>
          ) : (
            <span className="h-11 px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-[var(--text-brand)]" />
              Semua zona
            </span>
          )}

          <Link
            href="/inspeksi"
            className="h-11 px-4 rounded-full bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors duration-200 focus-ring-brand"
          >
            <Radio className="size-4" aria-hidden="true" />
            <span>Inspeksi Live Baru</span>
          </Link>
        </div>
      </div>

      {/* Calm Active-Learning Confirmation Banner */}
      {calibrationBanner && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[20px] bg-[var(--status-aman-bg)] border border-[var(--status-aman-solid)]/35 px-4 py-3.5 flex items-start justify-between gap-3 animate-enter"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles
              className="size-4 text-[var(--status-aman-fg)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-[13px] leading-5 text-[var(--status-aman-fg)]">
              <p className="font-bold">{calibrationBanner}</p>
              <p className="opacity-90 mt-0.5">
                Kalibrasi AI lokal tercatat: total{" "}
                <strong>{activeLearningCount} sampel</strong> verifikasi
                &quot;Terlihat Normal&quot; tersimpan di perangkat ini untuk
                mengurangi alarm palsu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCalibrationBanner(null)}
            aria-label="Tutup pesan kalibrasi"
            className="size-11 -mr-1.5 -my-1.5 rounded-full hover:bg-black/10 text-[var(--status-aman-fg)] flex items-center justify-center shrink-0 cursor-pointer focus-ring-brand"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* 2. FILTER PILL TABS (375px-safe padding & 44px touch target) */}
      <div
        className={`flex items-center justify-between gap-3 flex-wrap ${
          showMobileDetail ? "hidden lg:flex" : "flex"
        }`}
      >
        <div
          role="tablist"
          aria-label="Kategori temuan"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-[0_2px_8px_rgba(24,34,29,0.03)] max-w-full"
        >
          {(
            [
              {
                key: "perlu-dicek",
                label: `Perlu dicek (${counts["perlu-dicek"]})`,
              },
              { key: "dicatat", label: `Dicatat (${counts.dicatat})` },
              {
                key: "selesai",
                label:
                  counts.selesai > 0 ? `Selesai (${counts.selesai})` : "Selesai",
              },
            ] as const
          ).map((tab) => {
            const active = activeBucket === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveBucket(tab.key);
                  setMobileShowDetail(false);
                }}
                className={`min-h-11 px-3 sm:px-4 rounded-full text-[13px] font-semibold transition-colors duration-200 cursor-pointer focus-ring-brand ${
                  active
                    ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. IF FILTERED ZONE OR BARN HAS NO FINDINGS */}
      {zoneParam && zoneFiltered.length === 0 ? (
        <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 sm:p-12 text-center flex flex-col items-center gap-4 shadow-[0_10px_30px_-14px_rgba(24,34,29,0.05)]">
          <div className="rounded-[22px] bg-[var(--bg-brand-subtle)] p-4">
            <Illustration variant="ayam-sehat" className="w-40" />
          </div>
          <h2 className="font-display font-bold text-[22px] text-[var(--text-primary)]">
            Zona {zoneParam} terpantau aman
          </h2>
          <p className="text-[14px] leading-6 text-[var(--text-secondary)] max-w-[380px]">
            Tidak ada tanda kandidat feses berdarah, feses encer, atau sekam
            lembap abnormal di bagian ini.
          </p>
          <Button type="button" variant="Outline" onClick={clearZoneFilter}>
            Lihat Semua Zona
          </Button>
        </div>
      ) : barnFindings.length === 0 ? (
        <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 sm:p-12 text-center flex flex-col items-center gap-4 shadow-[0_10px_30px_-14px_rgba(24,34,29,0.05)]">
          <div className="rounded-[22px] bg-[var(--bg-brand-subtle)] p-4">
            <Illustration variant="ayam-sehat" className="w-40" />
          </div>
          <h2 className="font-display font-bold text-[22px] text-[var(--text-primary)]">
            Belum ada temuan di {activeBarn.name}
          </h2>
          <p className="text-[14px] leading-6 text-[var(--text-secondary)] max-w-[400px]">
            Seluruh petak terpantau normal. Mulai inspeksi live untuk memindai
            kondisi feses dan sekam tiap zona lewat kamera RGB.
          </p>
          <Link
            href="/inspeksi"
            className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] active:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[14px] leading-5 font-semibold transition-colors duration-200 select-none focus-ring-brand"
          >
            <Radio className="size-4 shrink-0" aria-hidden="true" />
            <span>Inspeksi Live Baru</span>
          </Link>
        </div>
      ) : (
        /* 4. MASTER-DETAIL GRID (Desktop Side-by-Side / Mobile List-to-Detail) */
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
          {/* LEFT: FINDING LIST */}
          <div
            className={`flex flex-col gap-3 ${
              showMobileDetail ? "hidden lg:flex" : "flex"
            }`}
          >
            {visibleList.length === 0 ? (
              <div className="rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-7 text-center flex flex-col items-center gap-3">
                <Illustration variant="ayam-sehat" className="w-32" />
                <p className="font-display font-bold text-[18px] text-[var(--text-primary)]">
                  {activeBucket === "perlu-dicek"
                    ? "Semua temuan penting sudah dicek"
                    : activeBucket === "selesai"
                      ? "Belum ada temuan yang ditandai selesai"
                      : "Tidak ada catatan tambahan"}
                </p>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  {activeBucket === "perlu-dicek"
                    ? "Cek tab Selesai untuk melihat riwayat pemeriksaan pagi ini."
                    : "Temuan yang sudah kamu periksa di kandang akan muncul di sini."}
                </p>
              </div>
            ) : (
              visibleList.map((item) => {
                const active = selectedFinding?.id === item.id;
                const thumbTone =
                  item.status === "Bahaya"
                    ? "bg-[var(--status-bahaya-bg)] text-[var(--status-bahaya-fg)]"
                    : item.status === "Waspada"
                      ? "bg-[var(--status-waspada-bg)] text-[var(--status-waspada-fg)]"
                      : "bg-[var(--status-aman-bg)] text-[var(--status-aman-fg)]";

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCard(item)}
                    className={`w-full text-left rounded-[22px] p-4 border transition-colors duration-200 flex items-center gap-3.5 cursor-pointer focus-ring-brand ${
                      active
                        ? "bg-[var(--bg-surface)] border-[var(--bg-brand)] ring-2 ring-[var(--bg-brand)]/15 shadow-[0_10px_26px_-14px_rgba(22,58,42,0.2)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--hijau-400)]"
                    }`}
                  >
                    <div
                      className={`size-14 rounded-[16px] flex flex-col items-center justify-center shrink-0 font-display font-bold ${thumbTone}`}
                    >
                      <Camera className="size-5 mb-0.5" aria-hidden="true" />
                      <span className="text-[11px] leading-none">
                        Zona {item.zone}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-[15px] leading-5 text-[var(--text-primary)] truncate">
                          {item.title}
                        </p>
                      </div>
                      <p className="text-[12px] text-[var(--text-secondary)] mt-1 truncate">
                        Zona {item.zone} · {item.shortMeta} · {item.time}
                      </p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <StatusBadge
                          status={
                            item.bucket === "selesai" ? "Aman" : item.status
                          }
                          label={
                            item.bucket === "selesai" ? "Sudah dicek" : undefined
                          }
                          className="!text-[12px] !py-0.5 !pl-2 !pr-2.5"
                        />
                        {item.validation === "akan-dicek" && (
                          <span className="text-[11px] font-semibold text-[var(--text-brand)]">
                            · Akan dicek
                          </span>
                        )}
                        {item.validation === "normal" && (
                          <span className="text-[11px] font-semibold text-[var(--status-aman-fg)]">
                            · Terlihat normal
                          </span>
                        )}
                        {item.validation === "dilaporkan" && (
                          <span className="text-[11px] font-semibold text-[var(--text-sekam-strong)]">
                            · Dilaporkan
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="size-4 text-[var(--text-secondary)] shrink-0 lg:hidden" />
                  </button>
                );
              })
            )}

            {/* Quiet reassuring note */}
            {activeBucket === "perlu-dicek" && counts.dicatat > 0 && (
              <div className="rounded-[18px] bg-[var(--bg-brand-subtle)] border border-[var(--border-subtle)] px-4 py-3 text-[12px] leading-5 text-[var(--text-secondary)]">
                Temuan ringan ({counts.dicatat}) disimpan tenang di tab{" "}
                <button
                  type="button"
                  onClick={() => setActiveBucket("dicatat")}
                  className="font-bold text-[var(--text-brand)] underline cursor-pointer"
                >
                  Dicatat
                </button>{" "}
                agar HP tidak terus berbunyi.
              </div>
            )}
          </div>

          {/* RIGHT: SELECTED FINDING DETAIL */}
          {selectedFinding && (
            <div
              key={selectedFinding.id}
              className={`rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7 shadow-[0_14px_36px_-16px_rgba(24,34,29,0.06)] flex-col gap-5 animate-enter ${
                showMobileDetail ? "flex" : "hidden lg:flex"
              }`}
            >
              {/* Mobile Back Bar (44px touch targets) */}
              <div className="flex lg:hidden items-center justify-between gap-2 pb-1 border-b border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="min-h-11 pr-3 rounded-full text-[14px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer focus-ring-brand"
                >
                  <ArrowLeft className="size-4" />
                  <span>Daftar temuan</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleReportVet(selectedFinding)}
                  aria-label="Bagikan ke dokter hewan"
                  className="size-11 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-strong)] flex items-center justify-center text-[var(--text-brand)] transition-colors duration-200 cursor-pointer focus-ring-brand"
                >
                  <Share2 className="size-4" />
                </button>
              </div>

              {/* Photographic AI Evidence Viewer */}
              <FindingVisualFrame
                finding={selectedFinding}
                photoIdx={photoIdx}
                onChangePhoto={setPhotoIdx}
              />

              {/* Title + Location */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h2 className="font-display font-extrabold text-[24px] sm:text-[26px] leading-8 text-[var(--text-primary)]">
                    {selectedFinding.title}
                  </h2>
                  <p className="text-[13px] text-[var(--text-secondary)] mt-1 inline-flex items-center gap-1.5 flex-wrap">
                    <MapPin className="size-3.5 text-[var(--text-brand)]" />
                    <span>
                      Zona {selectedFinding.zone} ·{" "}
                      {selectedFinding.distanceLabel} · {selectedFinding.time}
                    </span>
                  </p>
                </div>
                <StatusBadge
                  status={
                    selectedFinding.bucket === "selesai"
                      ? "Aman"
                      : selectedFinding.status
                  }
                  label={
                    selectedFinding.bucket === "selesai"
                      ? "Sudah dicek"
                      : undefined
                  }
                />
              </div>

              {/* Human-in-the-Loop 3-Action Verification Bar (aremyhens.fit pattern) */}
              <div className="rounded-[20px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-4 flex flex-col gap-3">
                <div>
                  <p className="text-[14px] font-bold text-[var(--text-primary)]">
                    Tindak lanjut & verifikasi lapangan
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Pilih aksi sesuai hasil cek langsung di kandang untuk
                    membantu kalibrasi AI lokal.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    aria-pressed={selectedFinding.validation === "akan-dicek"}
                    onClick={() =>
                      updateFinding(selectedFinding.id, {
                        validation: "akan-dicek",
                      })
                    }
                    className={`min-h-11 px-3.5 py-2 rounded-[14px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer border focus-ring-brand ${
                      selectedFinding.validation === "akan-dicek"
                        ? "bg-[var(--bg-brand)] text-[var(--text-on-brand)] border-[var(--bg-brand)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-brand-subtle)]"
                    }`}
                  >
                    <Check className="size-4 shrink-0" aria-hidden="true" />
                    <span>Akan Saya Cek</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={selectedFinding.validation === "normal"}
                    onClick={() => handleMarkNormal(selectedFinding)}
                    className={`min-h-11 px-3.5 py-2 rounded-[14px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer border focus-ring-brand ${
                      selectedFinding.validation === "normal"
                        ? "bg-[var(--status-aman-btn)] text-white border-[var(--status-aman-btn)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--status-aman-bg)]"
                    }`}
                  >
                    <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
                    <span>Terlihat Normal</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={selectedFinding.validation === "dilaporkan"}
                    onClick={() => handleReportVet(selectedFinding)}
                    className={`min-h-11 px-3.5 py-2 rounded-[14px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 cursor-pointer border focus-ring-brand ${
                      selectedFinding.validation === "dilaporkan"
                        ? "bg-[var(--surface-tint-sekam)] text-[var(--text-sekam-strong)] border-[var(--border-tint-sekam)]"
                        : "bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--surface-tint-sekam)]"
                    }`}
                  >
                    <MessageCircle
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Laporkan ke Dokter Hewan</span>
                  </button>
                </div>

                {selectedFinding.validation === "normal" && (
                  <p className="text-[12px] font-medium text-[var(--status-aman-fg)] bg-[var(--status-aman-bg)] rounded-[12px] px-3 py-2">
                    Dicatat sebagai Terlihat Normal. Total{" "}
                    <strong>{activeLearningCount} verifikasi</strong> tersimpan
                    untuk kalibrasi AI lokal kandang ini.
                  </p>
                )}
              </div>

              {/* 2-Column Calm Detail Cards: Why Flagged + Field Steps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left: Apa yang terlihat */}
                <div className="rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-3">
                    <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                      Apa yang terlihat
                    </h3>
                    <div className="flex items-start gap-2.5 text-[14px] leading-5 text-[var(--text-primary)]">
                      <Camera className="size-4 text-[var(--text-brand)] shrink-0 mt-0.5" />
                      <span>{selectedFinding.evidenceSummary}</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-[14px] leading-5 text-[var(--text-primary)]">
                      <Thermometer className="size-4 text-[var(--accent-sekam)] shrink-0 mt-0.5" />
                      <span>
                        Suhu sekitar{" "}
                        <strong>
                          {selectedFinding.tempC.toFixed(1).replace(".", ",")} °C
                        </strong>{" "}
                        · lembap <strong>{selectedFinding.humidityPct}%</strong>
                      </span>
                    </div>
                  </div>

                  <div className="rounded-[14px] bg-[var(--surface-tint-sekam)] border border-[var(--border-tint-sekam)] px-3.5 py-2.5 text-[12px] leading-5 text-[var(--text-sekam-strong)]">
                    Bukti RGB:{" "}
                    <strong>{selectedFinding.aiMeta.frameConsensus}</strong> ·{" "}
                    {selectedFinding.aiMeta.cameraAngleLabel} ·{" "}
                    {selectedFinding.aiMeta.modelName}
                  </div>
                </div>

                {/* Right: Langkah cek di kandang */}
                <div className="rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-3">
                    <h3 className="font-display font-bold text-[16px] text-[var(--text-primary)]">
                      Langkah cek di kandang
                    </h3>
                    <ol className="flex flex-col gap-2.5">
                      {selectedFinding.steps.map((step, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-[14px] leading-5 text-[var(--text-primary)]"
                        >
                          <span className="size-6 rounded-full bg-[var(--bg-brand-subtle)] text-[var(--text-brand)] text-[12px] font-bold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="pt-0.5">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <Link
                    href={`/lainnya?buka=kamus&topik=${selectedFinding.dictionarySlug}`}
                    className="min-h-11 rounded-[14px] bg-[var(--surface-tint-sekam)] hover:brightness-95 border border-[var(--border-tint-sekam)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px] font-semibold text-[var(--text-sekam-strong)] transition-all duration-200 focus-ring-brand"
                  >
                    <span className="inline-flex items-center gap-2">
                      <BookOpen className="size-4 shrink-0" />
                      <span>Buka kamus: {selectedFinding.dictionaryLabel}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </div>

              {/* Footer Disclaimer + Primary Actions */}
              <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[12px] leading-5 text-[var(--text-secondary)] max-w-[340px]">
                  Temuan awal untuk bantu cek kandang, bukan diagnosis medis.
                  Keputusan pengobatan tetap bersama dokter hewan.
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedFinding.bucket !== "selesai" && (
                    <Button
                      type="button"
                      variant="Outline"
                      leftIcon={<Check className="size-4" />}
                      onClick={() => handleMarkChecked(selectedFinding)}
                    >
                      Tandai Sudah Dicek
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="Primary"
                    leftIcon={<MessageCircle className="size-4" />}
                    onClick={() => handleReportVet(selectedFinding)}
                  >
                    Kirim ke Dokter Hewan
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {vetModalFinding && (
        <SendToVetModal
          open={true}
          finding={vetModalFinding}
          barnName={activeBarn.name}
          strain={activeBarn.strain}
          cycleDay={cycleDay}
          birdCount={activeBarn.birdCount}
          onReported={() =>
            updateFinding(vetModalFinding.id, { validation: "dilaporkan" })
          }
          onClose={() => setVetModalFinding(null)}
        />
      )}
    </div>
  );
}

export default function TemuanPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-[var(--radius-2xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 text-center text-[14px] text-[var(--text-secondary)]">
          Memuat temuan kandang...
        </div>
      }
    >
      <TemuanView />
    </Suspense>
  );
}
