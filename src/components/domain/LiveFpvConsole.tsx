"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  Camera,
  CheckCircle2,
  Compass,
  Crosshair,
  Eye,
  Film,
  Gauge,
  Info,
  Lightbulb,
  OctagonAlert,
  Pause,
  Play,
  Radar,
  Radio,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Thermometer,
  VideoOff,
  Wifi,
  WifiOff,
  Wind,
} from "lucide-react";
import { Button, StatusBadge } from "@/components/ui/primitives";
import {
  type BoundingBox,
  type CaptureSourceMode,
  type FecalSpotDetection,
  analyzeLiveFecalHeuristics,
  computeThi,
  getDemoClipForZone,
  getThiStatus,
  normalizeValidHttpUrl,
} from "@/lib/brover-ai";
import {
  type FindingItem,
  type ZoneTelemetry,
  getBarnZoneTelemetry,
  getCycleDayFromDoc,
  getStrainStandardByAge,
  useBroverStore,
} from "@/lib/store";

type FrameAnalysisResult = {
  id: string;
  capturedAt: string;
  sourceMode: CaptureSourceMode;
  zone: string;
  led5000kOn: boolean;
  frameMatches: boolean[];
  frameConsensus: string;
  imageSrc: string;
  imageAlt: string;
  videoSrc: string | null;
  videoTimestampSec: number | null;
  videoAttribution: string | null;
  modelName: string;
  boxes: BoundingBox[];
  status: "Bahaya" | "Waspada" | "Aman";
  tempC: number;
  humidityPct: number;
  steps: string[];
  dictionarySlug: string;
  dictionaryLabel: string;
  saved: boolean;
};

const SOURCE_OPTIONS: {
  id: CaptureSourceMode;
  label: string;
  shortTag: string;
  Icon: typeof Film;
}[] = [
  {
    id: "video-kandang",
    label: "Video Kandang",
    shortTag: "Video Dataset RGB",
    Icon: Film,
  },
  {
    id: "kamera-perangkat",
    label: "Kamera HP (RGB)",
    shortTag: "Kamera RGB Perangkat",
    Icon: Smartphone,
  },
  {
    id: "edge-rover",
    label: "Rover Wi-Fi Lokal",
    shortTag: "Edge Rover RGB Lokal",
    Icon: Wifi,
  },
];

function formatNowClock(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}.${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

function formatVideoClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

function getBoxStrokeColor(severity: BoundingBox["severity"]): string {
  if (severity === "Bahaya") return "#F87171";
  if (severity === "Waspada") return "#F59E0B";
  return "#34D399";
}

function getSeverityDotBg(severity: BoundingBox["severity"]): string {
  if (severity === "Bahaya") return "bg-[#F87171]";
  if (severity === "Waspada") return "bg-[#F59E0B]";
  return "bg-[#34D399]";
}

function getSeverityPillStyle(severity: BoundingBox["severity"]): string {
  if (severity === "Bahaya") {
    return "bg-[#3F1614] border-[#F87171]/60 text-[#FECACA]";
  }
  if (severity === "Waspada") {
    return "bg-[#3B2A07] border-[#F59E0B]/60 text-[#FDE68A]";
  }
  return "bg-[#153725] border-[#34D399]/60 text-[#A7F3D0]";
}

function deriveVisualKind(boxes: BoundingBox[]): FindingItem["visualKind"] {
  if (boxes.some((b) => b.modelClass === "fecal_blood_spot")) {
    return "feses-merah";
  }
  if (boxes.some((b) => b.modelClass === "fecal_green_candidate")) {
    return "feses-hijau";
  }
  if (
    boxes.some(
      (b) =>
        b.modelClass === "wet_clumped_litter" ||
        b.modelClass === "fecal_watery_candidate"
    )
  ) {
    return "sekam-lembap";
  }
  return "feses-normal";
}

/**
 * Draws raw unannotated video pixels onto a clean offscreen canvas, runs RGB/HSV fecal heuristics
 * on the raw frame (zero baked-in boxes), and exports a clean JPEG snapshot.
 */
function captureRawFecalFrame(
  video: HTMLVideoElement,
  targetW: number,
  targetH: number,
  runHeuristics: boolean
): { boxes: BoundingBox[]; snapshotUrl: string } | null {
  if (video.readyState < 2) return null;
  const offscreen = document.createElement("canvas");
  offscreen.width = targetW;
  offscreen.height = targetH;
  const ctx = offscreen.getContext("2d");
  if (!ctx) return null;

  const vw = video.videoWidth || targetW;
  const vh = video.videoHeight || targetH;
  const scale = Math.max(targetW / vw, targetH / vh);
  const drawW = vw * scale;
  const drawH = vh * scale;
  ctx.drawImage(video, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);

  const boxes = runHeuristics
    ? analyzeLiveFecalHeuristics(ctx, targetW, targetH)
    : [];
  try {
    const snapshotUrl = offscreen.toDataURL("image/jpeg", 0.82);
    return { boxes, snapshotUrl };
  } catch {
    return null;
  }
}

export function LiveFpvConsole({ initialZone }: { initialZone?: string }) {
  const {
    barns,
    activeBarnId,
    addFinding,
    edgeEndpointUrl,
    setEdgeEndpointUrl,
  } = useBroverStore();

  const activeBarn =
    barns.find((b) => b.id === activeBarnId) ?? barns[0] ?? null;

  const zoneList: ZoneTelemetry[] = useMemo(() => {
    if (!activeBarn) return [];
    return getBarnZoneTelemetry(activeBarn).flat();
  }, [activeBarn]);

  const cycleDay = activeBarn ? getCycleDayFromDoc(activeBarn.docEntryDate) : 18;
  const ageStandard = activeBarn
    ? getStrainStandardByAge(cycleDay, activeBarn.strain)
    : null;

  const normalizedInitialZone = initialZone?.trim().toUpperCase() || "B";

  // Core RGB Console state
  const [sourceMode, setSourceMode] =
    useState<CaptureSourceMode>("video-kandang");
  const [selectedZone, setSelectedZone] = useState<string>(
    normalizedInitialZone
  );
  const [ledOn, setLedOn] = useState<boolean>(true);
  const [showAllBoxes, setShowAllBoxes] = useState<boolean>(true);
  const [videoPlaying, setVideoPlaying] = useState<boolean>(true);
  const [videoCurrentTime, setVideoCurrentTime] = useState<number>(0);
  const [videoDuration, setVideoDuration] = useState<number>(14);
  const [prefersReducedMotion, setPrefersReducedMotion] =
    useState<boolean>(false);
  const [manualSpotId, setManualSpotId] = useState<string | null>(null);
  const [shutterFlash, setShutterFlash] = useState<boolean>(false);

  // Safety & motion state (speed strictly <= 0.10 m/s)
  const [joystick, setJoystick] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [deadManTripped, setDeadManTripped] = useState<boolean>(false);
  const [heartbeatMs, setHeartbeatMs] = useState<number>(142);
  const [obstacleOverrideCm, setObstacleOverrideCm] = useState<number | null>(
    null
  );

  // Live Browser RGB Camera state (strictly video only, audio: false)
  const [deviceStatus, setDeviceStatus] = useState<
    "idle" | "requesting" | "ready" | "error"
  >("idle");
  const [deviceErrorMsg, setDeviceErrorMsg] = useState<string>("");
  const [liveBoxes, setLiveBoxes] = useState<BoundingBox[]>([]);

  // Edge Rover Local Wi-Fi AP state
  const [edgeInput, setEdgeInput] = useState<string>(edgeEndpointUrl);
  const [edgeValidationError, setEdgeValidationError] = useState<string>("");
  const [edgeProbeState, setEdgeProbeState] = useState<
    "idle" | "probing" | "connected" | "offline"
  >("idle");
  const [edgeProbeDetail, setEdgeProbeDetail] = useState<string>("");
  const [edgeStreamError, setEdgeStreamError] = useState<boolean>(false);

  // 5-Frame Detail Feces Analysis state
  const [frameAnalyzing, setFrameAnalyzing] = useState<boolean>(false);
  const [frameProgress, setFrameProgress] = useState<number>(0);
  const [frameResult, setFrameResult] = useState<FrameAnalysisResult | null>(
    null
  );
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Refs
  const mountedRef = useRef<boolean>(true);
  const mediaRequestIdRef = useRef<number>(0);
  const sourceModeRef = useRef<CaptureSourceMode>(sourceMode);
  const demoVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveCameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const joystickPadRef = useRef<HTMLDivElement | null>(null);
  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const liveBoxesRef = useRef<BoundingBox[]>([]);
  const lastHeuristicRunRef = useRef<number>(0);
  const frameTimersRef = useRef<number[]>([]);
  const captureSessionIdRef = useRef<number>(0);
  const appliedInitialZoneRef = useRef<string | null>(null);

  useEffect(() => {
    sourceModeRef.current = sourceMode;
  }, [sourceMode]);

  // Sync external initialZone prop once per distinct ?zona= value (never resets user's zone switch on barn updates)
  useEffect(() => {
    if (!initialZone) {
      appliedInitialZoneRef.current = null;
      return;
    }
    const upper = initialZone.trim().toUpperCase();
    if (
      upper &&
      upper !== appliedInitialZoneRef.current &&
      zoneList.some((z) => z.code === upper)
    ) {
      appliedInitialZoneRef.current = upper;
      setSelectedZone(upper);
      setManualSpotId(null);
      setObstacleOverrideCm(null);
    }
  }, [initialZone, zoneList]);

  // Ensure selectedZone exists in active barn when switching barns
  useEffect(() => {
    if (zoneList.length === 0) return;
    if (!zoneList.some((z) => z.code === selectedZone)) {
      const priority =
        zoneList.find((z) => z.status === "Bahaya") ??
        zoneList.find((z) => z.status === "Waspada") ??
        zoneList[0];
      setSelectedZone(priority.code);
      setManualSpotId(null);
    }
  }, [zoneList, selectedZone]);

  useEffect(() => {
    setEdgeInput(edgeEndpointUrl);
  }, [edgeEndpointUrl]);

  // Honor prefers-reduced-motion automatically
  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) {
      setPrefersReducedMotion(true);
      setVideoPlaying(false);
    }
  }, []);

  const activeZoneTelemetry: ZoneTelemetry | null = useMemo(
    () =>
      zoneList.find((z) => z.code === selectedZone) ?? zoneList[0] ?? null,
    [zoneList, selectedZone]
  );

  const demoClip = useMemo(
    () => getDemoClipForZone(selectedZone),
    [selectedZone]
  );

  // Reset playback metadata & spot focus when switching zone clip
  useEffect(() => {
    setVideoDuration(demoClip.durationSec);
    setVideoCurrentTime(0);
    setManualSpotId(demoClip.spots[0]?.id ?? null);
    const vid = demoVideoRef.current;
    if (vid && sourceMode === "video-kandang") {
      vid.currentTime = 0;
      if (!prefersReducedMotion) {
        vid
          .play()
          .then(() => {
            if (mountedRef.current) setVideoPlaying(true);
          })
          .catch(() => {
            if (mountedRef.current) setVideoPlaying(false);
          });
      } else {
        vid.pause();
        setVideoPlaying(false);
      }
    }
  }, [demoClip.id, demoClip.durationSec, demoClip.spots, prefersReducedMotion, sourceMode]);

  // Determine active spot near current playback timestamp (or manual click)
  const activeSpot: FecalSpotDetection = useMemo(() => {
    const spots = demoClip.spots;
    if (spots.length === 0) {
      return demoClip.spots[0];
    }
    if (manualSpotId) {
      const explicit = spots.find((s) => s.id === manualSpotId);
      if (explicit) return explicit;
    }
    let nearest = spots[0];
    let bestDist = Math.abs(videoCurrentTime - nearest.timeSec);
    for (const sp of spots) {
      const d = Math.abs(videoCurrentTime - sp.timeSec);
      if (d < bestDist) {
        bestDist = d;
        nearest = sp;
      }
    }
    return nearest;
  }, [demoClip.spots, manualSpotId, videoCurrentTime]);

  // Visible overlay spots on top of demo video
  const visibleVideoSpots: FecalSpotDetection[] = useMemo(() => {
    if (showAllBoxes) return demoClip.spots;
    const nearby = demoClip.spots.filter(
      (s) => Math.abs(videoCurrentTime - s.timeSec) <= 2.2
    );
    if (nearby.length > 0) return nearby;
    return activeSpot ? [activeSpot] : [];
  }, [activeSpot, demoClip.spots, showAllBoxes, videoCurrentTime]);

  const validEdgeUrl = useMemo(
    () => normalizeValidHttpUrl(edgeEndpointUrl),
    [edgeEndpointUrl]
  );

  const isEdgeLiveConnected =
    sourceMode === "edge-rover" &&
    edgeProbeState === "connected" &&
    !edgeStreamError &&
    Boolean(validEdgeUrl);

  const hasLiveCamera = deviceStatus === "ready";

  const canRunFiveFrame =
    sourceMode === "video-kandang" ||
    (sourceMode === "kamera-perangkat" && hasLiveCamera) ||
    isEdgeLiveConnected;

  const fiveFrameDisabledReason = useMemo(() => {
    if (canRunFiveFrame) return null;
    if (sourceMode === "kamera-perangkat") {
      return "Aktifkan Kamera HP (RGB) terlebih dahulu atau beralih ke Video Kandang untuk menjalankan Analisis 5 Frame.";
    }
    return "Hubungkan Rover Wi-Fi Lokal terlebih dahulu atau beralih ke Video Kandang untuk menjalankan Analisis 5 Frame.";
  }, [canRunFiveFrame, sourceMode]);

  const liveTempC = activeZoneTelemetry?.tempC ?? demoClip.tempC;
  const liveHumidityPct =
    activeZoneTelemetry?.humidityPct ?? demoClip.humidityPct;
  const liveThi = computeThi(liveTempC, liveHumidityPct);
  const liveThiInfo = getThiStatus(liveThi);
  const liveAmmonia =
    activeZoneTelemetry?.ammoniaTrend ?? demoClip.ammoniaTrend;

  const activeObstacleCm = useMemo(() => {
    if (obstacleOverrideCm !== null) return obstacleOverrideCm;
    const forwardPush = joystick.y < 0 ? Math.round(-joystick.y * 18) : 0;
    return Math.max(12, demoClip.obstacleCm - forwardPush);
  }, [demoClip.obstacleCm, joystick.y, obstacleOverrideCm]);

  const ultrasonicBlocked = activeObstacleCm < 15;
  const motionLocked = deadManTripped || frameAnalyzing;

  // Rover speed strictly capped at <= 0.10 m/s
  const effectiveSpeedMs = useMemo(() => {
    if (motionLocked) return 0;
    if (ultrasonicBlocked && joystick.y < 0) return 0;
    const mag = Math.min(1, Math.hypot(joystick.x, joystick.y));
    return Math.round(mag * 10) / 100;
  }, [joystick.x, joystick.y, motionLocked, ultrasonicBlocked]);

  const directionLabel = useMemo(() => {
    if (deadManTripped) return "Rem Darurat";
    if (frameAnalyzing) return "Berhenti · Foto 5 Frame";
    if (ultrasonicBlocked && joystick.y < 0) return "Auto-Stop < 15 cm";
    if (Math.hypot(joystick.x, joystick.y) < 0.15) return "Siaga (0,00 m/dtk)";
    if (Math.abs(joystick.y) >= Math.abs(joystick.x)) {
      return joystick.y < 0 ? "Maju Pelan" : "Mundur Pelan";
    }
    return joystick.x < 0 ? "Belok Kiri" : "Belok Kanan";
  }, [deadManTripped, frameAnalyzing, joystick.x, joystick.y, ultrasonicBlocked]);

  useEffect(() => {
    joystickRef.current = motionLocked
      ? { x: 0, y: 0 }
      : ultrasonicBlocked && joystick.y < 0
        ? { x: joystick.x, y: 0 }
        : joystick;
  }, [joystick, motionLocked, ultrasonicBlocked]);

  // Dead-Man's Switch live heartbeat ticker (< 500 ms when healthy)
  useEffect(() => {
    if (deadManTripped || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setHeartbeatMs((prev) => 128 + ((prev * 7 + 19) % 64));
    }, 900);
    return () => window.clearInterval(timer);
  }, [deadManTripped, prefersReducedMotion]);

  // Stop live browser RGB camera cleanly
  const stopDeviceCamera = useCallback(() => {
    mediaRequestIdRef.current += 1;
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    if (liveCameraVideoRef.current) {
      liveCameraVideoRef.current.srcObject = null;
    }
    setLiveBoxes([]);
    liveBoxesRef.current = [];
  }, []);

  // Activate real browser RGB camera ONLY (audio: false strictly!)
  const startDeviceCamera = useCallback(async () => {
    stopDeviceCamera();
    const requestId = ++mediaRequestIdRef.current;

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setDeviceStatus("error");
      setDeviceErrorMsg(
        "Browser ini tidak mendukung akses kamera langsung (getUserMedia). Gunakan HTTPS atau beralih ke Video Kandang."
      );
      return;
    }

    setDeviceStatus("requesting");
    setDeviceErrorMsg("");

    const isStale = () =>
      !mountedRef.current ||
      requestId !== mediaRequestIdRef.current ||
      sourceModeRef.current !== "kamera-perangkat";

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (isStale()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaStreamRef.current = stream;
      if (liveCameraVideoRef.current) {
        liveCameraVideoRef.current.srcObject = stream;
        await liveCameraVideoRef.current.play().catch(() => {});
      }

      if (isStale()) {
        stream.getTracks().forEach((t) => t.stop());
        if (mediaStreamRef.current === stream) mediaStreamRef.current = null;
        return;
      }

      setDeviceStatus("ready");
    } catch (err) {
      if (isStale()) return;
      setDeviceStatus("error");
      const msg =
        err instanceof Error && err.name === "NotAllowedError"
          ? "Izin kamera RGB ditolak oleh browser. Aktifkan izin kamera di bilah alamat lalu tekan Coba Lagi."
          : "Perangkat kamera RGB tidak terdeteksi. Kamu tetap bisa menguji deteksi feses lewat tab Video Kandang.";
      setDeviceErrorMsg(msg);
    }
  }, [stopDeviceCamera]);

  const cancelFiveFrameAnalysis = useCallback(() => {
    captureSessionIdRef.current += 1;
    for (const id of frameTimersRef.current) {
      window.clearTimeout(id);
    }
    frameTimersRef.current = [];
    setFrameAnalyzing(false);
    setFrameProgress(0);
    setShutterFlash(false);
  }, []);

  useEffect(() => {
    if (sourceMode !== "kamera-perangkat") {
      stopDeviceCamera();
      setDeviceStatus("idle");
      setDeviceErrorMsg("");
    }
  }, [sourceMode, stopDeviceCamera]);

  useEffect(() => {
    cancelFiveFrameAnalysis();
  }, [sourceMode, selectedZone, cancelFiveFrameAnalysis]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopDeviceCamera();
      captureSessionIdRef.current += 1;
      for (const id of frameTimersRef.current) {
        window.clearTimeout(id);
      }
      frameTimersRef.current = [];
    };
  }, [stopDeviceCamera]);

  // Scoped Keyboard WASD / Arrow navigation support
  useEffect(() => {
    const pressed = new Set<string>();

    const syncFromKeys = () => {
      let x = 0;
      let y = 0;
      if (pressed.has("w") || pressed.has("arrowup")) y -= 1;
      if (pressed.has("s") || pressed.has("arrowdown")) y += 1;
      if (pressed.has("a") || pressed.has("arrowleft")) x -= 1;
      if (pressed.has("d") || pressed.has("arrowright")) x += 1;
      const mag = Math.hypot(x, y);
      if (mag > 1) {
        x /= mag;
        y /= mag;
      }
      setJoystick({ x, y });
    };

    const resetKeys = () => {
      if (pressed.size > 0) pressed.clear();
      setJoystick({ x: 0, y: 0 });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      const isWasd = key === "w" || key === "a" || key === "s" || key === "d";
      const isArrow =
        key === "arrowup" ||
        key === "arrowdown" ||
        key === "arrowleft" ||
        key === "arrowright";

      if (isArrow && document.activeElement !== joystickPadRef.current) {
        return;
      }

      if (isWasd || isArrow) {
        e.preventDefault();
        pressed.add(key);
        syncFromKeys();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (pressed.has(key)) {
        pressed.delete(key);
        syncFromKeys();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", resetKeys);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", resetKeys);
    };
  }, []);

  // Live RGB Camera Canvas Render Loop (runs ONLY in kamera-perangkat mode)
  useEffect(() => {
    if (sourceMode !== "kamera-perangkat") return;
    let rafId: number | null = null;

    const drawBoxes = (
      ctx: CanvasRenderingContext2D,
      boxes: BoundingBox[],
      w: number,
      h: number
    ) => {
      const toDraw = showAllBoxes ? boxes : boxes.slice(0, 1);
      for (const box of toDraw) {
        const bx = (box.xPct / 100) * w;
        const by = (box.yPct / 100) * h;
        const bw = (box.wPct / 100) * w;
        const bh = (box.hPct / 100) * h;
        const color = getBoxStrokeColor(box.severity);

        ctx.fillStyle =
          box.severity === "Bahaya"
            ? "rgba(248, 113, 113, 0.14)"
            : box.severity === "Waspada"
              ? "rgba(245, 158, 11, 0.14)"
              : "rgba(52, 211, 153, 0.11)";
        ctx.fillRect(bx, by, bw, bh);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);

        const corner = Math.min(18, bw * 0.24, bh * 0.24);
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(bx, by + corner);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + corner, by);
        ctx.moveTo(bx + bw - corner, by);
        ctx.lineTo(bx + bw, by);
        ctx.lineTo(bx + bw, by + corner);
        ctx.moveTo(bx, by + bh - corner);
        ctx.lineTo(bx, by + bh);
        ctx.lineTo(bx + corner, by + bh);
        ctx.moveTo(bx + bw - corner, by + bh);
        ctx.lineTo(bx + bw, by + bh);
        ctx.lineTo(bx + bw, by + bh - corner);
        ctx.stroke();

        const caption = `${box.label} · ${Math.round(box.confidence * 100)}%`;
        ctx.font = "600 13px 'Plus Jakarta Sans', system-ui, sans-serif";
        const textW = ctx.measureText(caption).width;
        const tagW = textW + 16;
        const tagH = 24;
        const tagX = Math.max(8, Math.min(w - tagW - 8, bx));
        const tagY = by > tagH + 8 ? by - tagH - 4 : by + 6;

        ctx.fillStyle = "rgba(14, 23, 18, 0.92)";
        ctx.beginPath();
        ctx.roundRect(tagX, tagY, tagW, tagH, 6);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#EEF5EF";
        ctx.textBaseline = "middle";
        ctx.fillText(caption, tagX + 8, tagY + tagH / 2);
      }
    };

    const renderLive = (now: number) => {
      const canvas = liveCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "#0E1712";
      ctx.fillRect(0, 0, w, h);

      const video = liveCameraVideoRef.current;
      if (video && video.readyState >= 2 && deviceStatus === "ready") {
        const vw = video.videoWidth || w;
        const vh = video.videoHeight || h;
        const scale = Math.max(w / vw, h / vh);
        const drawW = vw * scale;
        const drawH = vh * scale;
        ctx.drawImage(video, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);

        if (now - lastHeuristicRunRef.current > 240) {
          lastHeuristicRunRef.current = now;
          const detected = analyzeLiveFecalHeuristics(ctx, w, h);
          liveBoxesRef.current = detected;
          setLiveBoxes(detected);
        }

        if (!ledOn) {
          ctx.fillStyle = "rgba(8, 15, 11, 0.36)";
          ctx.fillRect(0, 0, w, h);
        }

        drawBoxes(ctx, liveBoxesRef.current, w, h);
      }

      rafId = window.requestAnimationFrame(renderLive);
    };

    rafId = window.requestAnimationFrame(renderLive);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [deviceStatus, ledOn, showAllBoxes, sourceMode]);

  // Demo video transport controls
  const handleToggleDemoPlay = () => {
    const vid = demoVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid
        .play()
        .then(() => {
          if (mountedRef.current) setVideoPlaying(true);
        })
        .catch(() => {});
    } else {
      vid.pause();
      setVideoPlaying(false);
    }
  };

  const handleSeekToTime = (sec: number, spotId?: string) => {
    const clamped = Math.max(0, Math.min(videoDuration || demoClip.durationSec, sec));
    setVideoCurrentTime(clamped);
    if (spotId) {
      setManualSpotId(spotId);
    } else {
      setManualSpotId(null);
    }
    const vid = demoVideoRef.current;
    if (vid) {
      try {
        vid.currentTime = clamped;
      } catch {
        // Ignore seek before metadata loaded
      }
    }
  };

  // Virtual Joystick pointer handlers
  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const pad = joystickPadRef.current;
    if (!pad || motionLocked) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2 - 18;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const nx = dist > 0 ? (dx / dist) * (clampedDist / maxR) : 0;
    const ny = dist > 0 ? (dy / dist) * (clampedDist / maxR) : 0;
    setJoystick({ x: nx, y: ny });
  };

  const handleJoystickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (motionLocked) return;
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoystickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0 && e.pointerType === "mouse") return;
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handleJoystickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setJoystick({ x: 0, y: 0 });
  };

  // Edge Rover AP validated connection probe
  const handleProbeEdgeRover = async () => {
    const valid = normalizeValidHttpUrl(edgeInput);
    if (!valid) {
      setEdgeValidationError(
        "Masukkan alamat http:// atau https:// valid milik Edge Rover (contoh: http://192.168.4.1), bukan path relatif atau alamat web ini."
      );
      setEdgeProbeState("offline");
      setEdgeStreamError(false);
      return;
    }

    setEdgeValidationError("");
    setEdgeEndpointUrl(valid);
    setEdgeStreamError(false);
    setEdgeProbeState("probing");
    setEdgeProbeDetail(
      `Menghubungi ${valid}/status dan memeriksa aliran RGB MJPEG...`
    );

    const started = performance.now();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 2200);

    try {
      const res = await fetch(`${valid}/status`, {
        mode: "cors",
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      if (res.ok) {
        const ms = Math.max(8, Math.round(performance.now() - started));
        if (!mountedRef.current) return;
        setEdgeProbeState("connected");
        setEdgeStreamError(false);
        setEdgeProbeDetail(
          `Terhubung (${ms} ms) ke ${valid}. Aliran kamera RGB /video_feed aktif.`
        );
        return;
      }
      throw new Error(`HTTP ${res.status}`);
    } catch {
      window.clearTimeout(timeout);
      if (!mountedRef.current) return;

      const streamReachable = await new Promise<boolean>((resolve) => {
        const probeImg = new window.Image();
        const imgTimer = window.setTimeout(() => {
          probeImg.src = "";
          resolve(false);
        }, 2200);
        probeImg.onload = () => {
          window.clearTimeout(imgTimer);
          resolve(true);
        };
        probeImg.onerror = () => {
          window.clearTimeout(imgTimer);
          resolve(false);
        };
        probeImg.src = `${valid}/video_feed?probe=${Date.now()}`;
      });

      if (!mountedRef.current) return;

      if (streamReachable) {
        const ms = Math.max(12, Math.round(performance.now() - started));
        setEdgeProbeState("connected");
        setEdgeStreamError(false);
        setEdgeProbeDetail(
          `Aliran RGB MJPEG terdeteksi (${ms} ms) dari ${valid}/video_feed.`
        );
      } else {
        setEdgeProbeState("offline");
        setEdgeStreamError(false);
        setEdgeProbeDetail(
          `Tidak ada respons status atau stream MJPEG dari ${valid} dalam 2,2 dtk. Pastikan HP tersambung ke Wi-Fi AP BROVER-AP-7F2A.`
        );
      }
    }
  };

  // Analisis Detail Feses (5 Frame)
  const handleStartFiveFrameAnalysis = () => {
    if (frameAnalyzing || !canRunFiveFrame) return;

    for (const id of frameTimersRef.current) {
      window.clearTimeout(id);
    }
    frameTimersRef.current = [];
    const sessionId = ++captureSessionIdRef.current;

    const snapSourceMode = sourceMode;
    const snapZone = selectedZone;
    const snapTempC = liveTempC;
    const snapHumidityPct = liveHumidityPct;
    const snapDemoClip = demoClip;
    const snapActiveSpot = activeSpot;
    const snapTimestampSec = Math.round(
      demoVideoRef.current?.currentTime ?? snapActiveSpot?.timeSec ?? 3
    );
    const snapEdgeUrl = validEdgeUrl;

    setJoystick({ x: 0, y: 0 });
    setLedOn(true);
    setFrameAnalyzing(true);
    setFrameProgress(0);
    setFrameResult(null);
    setSaveNotice(null);

    const capturedFrames: { boxes: BoundingBox[]; snapshotUrl: string }[] = [];

    for (let i = 1; i <= 5; i++) {
      const tid = window.setTimeout(() => {
        if (!mountedRef.current || sessionId !== captureSessionIdRef.current) {
          return;
        }
        setShutterFlash(true);
        const flashTid = window.setTimeout(() => {
          if (mountedRef.current && sessionId === captureSessionIdRef.current) {
            setShutterFlash(false);
          }
        }, 110);
        frameTimersRef.current.push(flashTid);
        setFrameProgress(i);

        let frameBoxes: BoundingBox[] = [];
        let snapUrl = "";

        if (snapSourceMode === "kamera-perangkat" && liveCameraVideoRef.current) {
          const rawCapture = captureRawFecalFrame(
            liveCameraVideoRef.current,
            960,
            540,
            true
          );
          if (rawCapture) {
            frameBoxes = rawCapture.boxes;
            snapUrl = rawCapture.snapshotUrl;
          }
        } else if (snapSourceMode === "edge-rover" && snapEdgeUrl) {
          frameBoxes = [];
          snapUrl = `${snapEdgeUrl}/video_feed`;
        } else {
          // Video Kandang mode: capture frame from playing video if decodable, fallback to crisp crop image
          const vidCapture = demoVideoRef.current
            ? captureRawFecalFrame(demoVideoRef.current, 640, 360, false)
            : null;
          frameBoxes = snapDemoClip.boxes;
          snapUrl =
            vidCapture?.snapshotUrl ||
            snapActiveSpot?.cropImageSrc ||
            snapDemoClip.imageSrc;
        }

        capturedFrames.push({ boxes: frameBoxes, snapshotUrl: snapUrl });

        if (i === 5) {
          const hasAbnormal = (boxes: BoundingBox[]) =>
            boxes.some((b) => b.severity !== "Aman");

          const frameMatches =
            snapSourceMode === "kamera-perangkat"
              ? capturedFrames.map((f) => f.boxes.length > 0)
              : snapSourceMode === "edge-rover"
                ? capturedFrames.map((f) => Boolean(f.snapshotUrl))
                : snapDemoClip.status === "Bahaya"
                  ? [true, true, true, true, true]
                  : snapDemoClip.status === "Waspada"
                    ? [true, true, false, true, true]
                    : [true, true, true, true, true];

          const matchCount = frameMatches.filter(Boolean).length;
          const bestFrame =
            capturedFrames.find((f) => hasAbnormal(f.boxes)) ??
            capturedFrames.find((f) => Boolean(f.snapshotUrl)) ??
            capturedFrames[capturedFrames.length - 1];

          const finalBoxes = bestFrame?.boxes ?? [];
          const status: "Bahaya" | "Waspada" | "Aman" = finalBoxes.some(
            (b) => b.severity === "Bahaya"
          )
            ? "Bahaya"
            : finalBoxes.some((b) => b.severity === "Waspada")
              ? "Waspada"
              : "Aman";

          const consensusText =
            status === "Aman"
              ? `${matchCount}/5 frame stabil normal`
              : `${matchCount}/5 frame konsisten`;

          const isVideoDemo = snapSourceMode === "video-kandang";
          const capturedSteps = isVideoDemo
            ? snapDemoClip.steps
            : [
                `Periksa kondisi feses dan sekam secara langsung di Zona ${snapZone}`,
                "Tambahkan sekam kering baru bila lantai terlihat basah atau menggumpal",
                "Catat hasil pemeriksaan dan konsultasikan dengan dokter hewan bila ditemukan bercak kemerahan atau kehijauan",
              ];

          const topClass = finalBoxes[0]?.modelClass;
          const dictSlug = isVideoDemo
            ? snapActiveSpot?.dictionarySlug ?? snapDemoClip.dictionarySlug
            : topClass === "fecal_green_candidate"
              ? "nd"
              : topClass === "wet_clumped_litter" ||
                  topClass === "fecal_watery_candidate"
                ? "kolibasilosis"
                : "koksidiosis";

          const dictLabel = isVideoDemo
            ? snapDemoClip.dictionaryLabel
            : topClass === "fecal_green_candidate"
              ? "Feses Kehijauan (Indikasi ND / Pencernaan)"
              : topClass === "wet_clumped_litter" ||
                  topClass === "fecal_watery_candidate"
                ? "Diare & Sekam Lembap"
                : "Koksidiosis & Kualitas Sekam";

          setFrameResult({
            id: `frame-${Date.now()}`,
            capturedAt: formatNowClock(),
            sourceMode: snapSourceMode,
            zone: snapZone,
            led5000kOn: true,
            frameMatches,
            frameConsensus: consensusText,
            imageSrc:
              bestFrame?.snapshotUrl ||
              snapActiveSpot?.cropImageSrc ||
              snapDemoClip.imageSrc,
            imageAlt:
              snapSourceMode === "kamera-perangkat"
                ? `Tangkapan kamera RGB perangkat pada Zona ${snapZone} untuk verifikasi feses 5 frame`
                : snapSourceMode === "edge-rover"
                  ? `Tangkapan aliran langsung kamera RGB Edge Rover pada Zona ${snapZone}`
                  : snapActiveSpot?.cropImageAlt ?? snapDemoClip.imageAlt,
            videoSrc: isVideoDemo ? snapDemoClip.videoSrc : null,
            videoTimestampSec: isVideoDemo ? snapTimestampSec : null,
            videoAttribution: isVideoDemo ? snapDemoClip.videoAttribution : null,
            modelName:
              snapSourceMode === "kamera-perangkat"
                ? "Heuristik RGB/HSV Kamera Perangkat · CV Feses"
                : snapSourceMode === "edge-rover"
                  ? `Edge Rover SBC (${snapEdgeUrl ?? "lokal"}) · RGB 45°`
                  : snapDemoClip.modelName,
            boxes: finalBoxes,
            status,
            tempC: snapTempC,
            humidityPct: snapHumidityPct,
            steps: capturedSteps,
            dictionarySlug: dictSlug,
            dictionaryLabel: dictLabel,
            saved: false,
          });
          setFrameAnalyzing(false);
        }
      }, i * 300);
      frameTimersRef.current.push(tid);
    }
  };

  // Save 5-Frame RGB Feces Result to /temuan
  const handleSaveFrameToFindings = () => {
    if (!frameResult || !activeBarn || frameResult.saved) return;

    const visualKind = deriveVisualKind(frameResult.boxes);
    const timeTag =
      frameResult.videoTimestampSec !== null
        ? ` · menit ${formatVideoClock(frameResult.videoTimestampSec)}`
        : "";

    const newFinding: FindingItem = {
      id: `temuan-rgb-${Date.now()}`,
      barnId: activeBarn.id,
      zone: frameResult.zone,
      distanceLabel: `inspeksi RGB 45° lantai${timeTag}`,
      time: frameResult.capturedAt,
      title:
        frameResult.status === "Aman"
          ? `Kondisi feses Zona ${frameResult.zone} terpantau normal`
          : frameResult.boxes[0]?.label
            ? `${frameResult.boxes[0].label} di Zona ${frameResult.zone}`
            : `Kandidat anomali feses Zona ${frameResult.zone}`,
      shortMeta: `${frameResult.frameConsensus} · ${frameResult.boxes.length} titik feses`,
      evidenceSummary: `Hasil verifikasi 5 frame kamera RGB 45° (${frameResult.modelName}): ${frameResult.frameConsensus}. Skrining awal, bukan diagnosis medis.`,
      status: frameResult.status,
      bucket: frameResult.status === "Bahaya" ? "perlu-dicek" : "dicatat",
      validation: "belum",
      photoCount: 5,
      visualKind,
      tempC: frameResult.tempC,
      humidityPct: frameResult.humidityPct,
      steps: frameResult.steps,
      dictionarySlug: frameResult.dictionarySlug,
      dictionaryLabel: frameResult.dictionaryLabel,
      aiMeta: {
        captureSource: frameResult.sourceMode,
        modelName: frameResult.modelName,
        frameConsensus: frameResult.frameConsensus,
        led5000kOn: frameResult.led5000kOn,
        cameraAngleLabel: "Kamera RGB 45° Lantai",
        imageSrc: frameResult.imageSrc,
        imageAlt: frameResult.imageAlt,
        videoSrc: frameResult.videoSrc,
        videoTimestampSec: frameResult.videoTimestampSec,
        videoAttribution: frameResult.videoAttribution,
        boxes: frameResult.boxes,
      },
    };

    addFinding(newFinding);
    setFrameResult({ ...frameResult, saved: true });
    setSaveNotice(
      `Temuan feses 5 frame Zona ${frameResult.zone} disimpan ke Daftar Temuan.`
    );
  };

  if (!activeBarn) return null;

  const activeModeMeta =
    SOURCE_OPTIONS.find((s) => s.id === sourceMode) ?? SOURCE_OPTIONS[0];

  const effectiveDuration = Math.max(1, videoDuration || demoClip.durationSec);
  const timelinePct = Math.min(
    100,
    Math.max(0, (videoCurrentTime / effectiveDuration) * 100)
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Hidden video node backing Live Browser RGB Camera canvas */}
      <video
        ref={liveCameraVideoRef}
        playsInline
        muted
        autoPlay
        className="sr-only"
        aria-hidden="true"
      />

      {/* Save Confirmation Strip */}
      {saveNotice && (
        <div
          role="status"
          className="rounded-[18px] bg-[var(--status-aman-bg)] border border-[var(--status-aman-solid)]/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[var(--status-aman-fg)]"
        >
          <div className="flex items-center gap-2 text-[14px] font-semibold">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{saveNotice}</span>
          </div>
          <Link
            href="/temuan"
            className="min-h-11 px-4 rounded-[var(--radius-md)] bg-[var(--bg-brand)] hover:bg-[var(--bg-brand-hover)] text-[var(--text-on-brand)] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors focus-ring-brand"
          >
            <span>Buka di Temuan</span>
          </Link>
        </div>
      )}

      {/* MAIN DARK FOREST RGB FECES VIDEO AI BAY */}
      <section
        aria-label="Konsol Video Feses RGB BROVER"
        className="rounded-[24px] bg-[#0E1712] border border-[#24372D] text-[#EEF5EF] p-4 sm:p-5 lg:p-6 shadow-[0_20px_48px_-18px_rgba(10,20,14,0.55)] flex flex-col gap-5"
      >
        {/* TOP SOURCE MODE TABS + HONEST BADGE */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Pilih sumber kamera RGB"
            className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 rounded-[16px] bg-[#14231B] border border-[#24372D]"
          >
            {SOURCE_OPTIONS.map(({ id, label, Icon }) => {
              const active = sourceMode === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSourceMode(id)}
                  className={`min-h-11 px-3.5 rounded-[12px] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-ring-on-dark ${
                    active
                      ? "bg-[#2E7D4F] text-white shadow-xs"
                      : "text-[#B9CEBF] hover:text-white hover:bg-[#1C3025]"
                  }`}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="min-h-11 px-3.5 rounded-full bg-[#172920] border border-[#2E483A] text-[12px] font-semibold text-[#A7F3D0] inline-flex items-center gap-2">
              <Radio className="size-3.5 text-[#6EE7B7]" aria-hidden="true" />
              <span>{activeModeMeta.shortTag}</span>
            </span>

            <label className="min-h-11 px-3.5 rounded-full bg-[#172920] hover:bg-[#223B2E] border border-[#2E483A] text-[12px] font-semibold text-[#EEF5EF] inline-flex items-center gap-2 transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={showAllBoxes}
                onChange={(e) => setShowAllBoxes(e.target.checked)}
                className="size-4 accent-[#6EE7B7] rounded cursor-pointer"
              />
              <span>Tampilkan semua kotak detektor</span>
            </label>
          </div>
        </div>

        {/* MAIN 2-COLUMN WORKSPACE: RGB VIDEO AI VIEWPORT + SPOT REEL (LEFT) & SAFETY DECK (RIGHT) */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5 items-start">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-4 min-w-0">
            {/* 16:9 RGB VIDEO / LIVE CAMERA VIEWPORT */}
            <div className="relative rounded-[18px] overflow-hidden border border-[#2B4236] bg-[#0B120E] aspect-video w-full">
              {/* MODE 1: REAL LOOPING PUBLIC BARN MP4 VIDEO + INTERACTIVE DETECTION RETICLES */}
              {sourceMode === "video-kandang" && (
                <>
                  <video
                    key={demoClip.id}
                    ref={demoVideoRef}
                    src={demoClip.videoSrc}
                    poster={demoClip.posterSrc}
                    autoPlay={!prefersReducedMotion}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={(e) => {
                      const dur = e.currentTarget.duration;
                      if (Number.isFinite(dur) && dur > 0) {
                        setVideoDuration(dur);
                      }
                    }}
                    onTimeUpdate={(e) => {
                      const t = e.currentTarget.currentTime;
                      setVideoCurrentTime(t);
                      // Release manual pin once user lets video roll far past it
                      if (manualSpotId) {
                        const pinned = demoClip.spots.find(
                          (s) => s.id === manualSpotId
                        );
                        if (pinned && Math.abs(t - pinned.timeSec) > 3.5) {
                          setManualSpotId(null);
                        }
                      }
                    }}
                    onPlay={() => setVideoPlaying(true)}
                    onPause={() => setVideoPlaying(false)}
                    aria-label={`Putar ulang video kandang broiler Zona ${selectedZone}: ${demoClip.title}`}
                    className={`w-full h-full object-cover block transition-[filter] duration-300 ${
                      ledOn
                        ? "brightness-105 contrast-105 saturate-100"
                        : "brightness-[0.58] contrast-95 saturate-75"
                    }`}
                  />

                  {!ledOn && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[#0B130E]/35 pointer-events-none"
                    />
                  )}

                  {/* Interactive Detector Bounding Boxes & Target Rings */}
                  <div className="absolute inset-0 z-10 pointer-events-none">
                    {visibleVideoSpots.map((spot) => {
                      const isActive = activeSpot?.id === spot.id;
                      const strokeColor = getBoxStrokeColor(spot.severity);
                      const fillBg =
                        spot.severity === "Bahaya"
                          ? "rgba(248, 113, 113, 0.16)"
                          : spot.severity === "Waspada"
                            ? "rgba(245, 158, 11, 0.16)"
                            : "rgba(52, 211, 153, 0.13)";

                      return (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => handleSeekToTime(spot.timeSec, spot.id)}
                          aria-label={`Titik ${spot.spotNumber}: ${spot.label} (${Math.round(
                            spot.confidence * 100
                          )}%) di ${spot.timeLabel}`}
                          style={{
                            left: `${spot.xPct}%`,
                            top: `${spot.yPct}%`,
                            width: `${spot.wPct}%`,
                            height: `${spot.hPct}%`,
                            borderColor: strokeColor,
                            backgroundColor: isActive ? fillBg : "transparent",
                          }}
                          className={`pointer-events-auto absolute rounded-[8px] border-2 transition-all duration-200 cursor-pointer focus-ring-on-dark ${
                            isActive
                              ? "opacity-100 shadow-[0_0_0_2px_rgba(14,23,18,0.85)] z-20"
                              : "opacity-75 hover:opacity-100 z-10"
                          }`}
                        >
                          {/* Corner Target Brackets */}
                          <span
                            aria-hidden="true"
                            style={{ borderColor: strokeColor }}
                            className="absolute -top-0.5 -left-0.5 size-2.5 border-t-[3px] border-l-[3px] rounded-tl-[4px]"
                          />
                          <span
                            aria-hidden="true"
                            style={{ borderColor: strokeColor }}
                            className="absolute -top-0.5 -right-0.5 size-2.5 border-t-[3px] border-r-[3px] rounded-tr-[4px]"
                          />
                          <span
                            aria-hidden="true"
                            style={{ borderColor: strokeColor }}
                            className="absolute -bottom-0.5 -left-0.5 size-2.5 border-b-[3px] border-l-[3px] rounded-bl-[4px]"
                          />
                          <span
                            aria-hidden="true"
                            style={{ borderColor: strokeColor }}
                            className="absolute -bottom-0.5 -right-0.5 size-2.5 border-b-[3px] border-r-[3px] rounded-br-[4px]"
                          />

                          {/* Center Target Ring on Active Spot */}
                          {isActive && (
                            <span
                              aria-hidden="true"
                              style={{ borderColor: strokeColor }}
                              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-5 rounded-full border-2"
                            />
                          )}

                          {/* Compact Label Tag (full label on active/desktop; concise #N % on inactive mobile to prevent collisions) */}
                          <span
                            style={{ borderColor: strokeColor }}
                            className={`absolute ${
                              spot.xPct > 55 ? "right-0" : "left-0"
                            } px-1.5 py-0.5 rounded-[5px] bg-[#0E1712]/92 border text-[10px] leading-none font-bold text-[#EEF5EF] whitespace-nowrap shadow-xs ${
                              spot.yPct < 20 ? "-bottom-5" : "-top-5"
                            } ${isActive ? "z-10" : "z-0"}`}
                          >
                            #{spot.spotNumber}{" "}
                            <span className={isActive ? "inline" : "hidden sm:inline"}>
                              {spot.label} ·{" "}
                            </span>
                            {Math.round(spot.confidence * 100)}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* MODE 2: LIVE BROWSER RGB CAMERA CANVAS */}
              {sourceMode === "kamera-perangkat" && (
                <canvas
                  ref={liveCanvasRef}
                  width={960}
                  height={540}
                  aria-label={`Tampilan kamera RGB langsung Zona ${selectedZone}`}
                  className="w-full h-full block object-cover"
                />
              )}

              {/* MODE 3: EDGE ROVER RGB MJPEG STREAM */}
              {sourceMode === "edge-rover" && isEdgeLiveConnected && validEdgeUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`${validEdgeUrl}/video_feed`}
                  alt="Aliran kamera RGB langsung Edge Rover"
                  width={1280}
                  height={720}
                  onError={() => {
                    setEdgeStreamError(true);
                    setEdgeProbeState("offline");
                    setEdgeProbeDetail(
                      `Aliran MJPEG dari ${validEdgeUrl}/video_feed terputus. Periksa koneksi Wi-Fi BROVER-AP-7F2A lalu uji ulang.`
                    );
                  }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}

              {/* Shutter Flash for 5-Frame Capture */}
              {shutterFlash && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 z-30 bg-white/45 pointer-events-none"
                />
              )}

              {/* Top Single-Row HUD Overlay (max 2 pills, clean at 390px) */}
              <div className="absolute top-2 sm:top-3 inset-x-2 sm:inset-x-3 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 pointer-events-none z-20">
                <div className="min-w-0 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full bg-[#0E1712]/88 border border-[#2E483A] text-[10px] sm:text-[12px] font-semibold text-[#EEF5EF] inline-flex items-center gap-1.5 max-w-[60%] sm:max-w-[68%]">
                  <Eye
                    className="size-3 sm:size-3.5 text-[#6EE7B7] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {sourceMode === "kamera-perangkat"
                      ? "Heuristik RGB/HSV · CV Feses"
                      : sourceMode === "edge-rover"
                        ? `Edge SBC · ${validEdgeUrl ?? edgeEndpointUrl}`
                        : demoClip.modelName}
                  </span>
                </div>

                <div className="shrink-0 px-2.5 py-1 rounded-full bg-[#0E1712]/88 border border-[#2E483A] text-[10px] sm:text-[11px] font-mono text-[#D1E3D6] inline-flex items-center gap-1.5">
                  <span>
                    {sourceMode === "video-kandang"
                      ? `${formatVideoClock(videoCurrentTime)} / ${formatVideoClock(
                          effectiveDuration
                        )}`
                      : ledOn
                        ? "LED 5000K"
                        : "LED MATI"}
                  </span>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline">
                    {ledOn ? "LED 5000K" : "LED MATI"}
                  </span>
                </div>
              </div>

              {/* Activation Overlay for Kamera HP (RGB) */}
              {sourceMode === "kamera-perangkat" && deviceStatus !== "ready" && (
                <div className="absolute inset-0 z-20 bg-[#0E1712]/90 flex flex-col items-center justify-center p-5 text-center gap-3.5">
                  <div className="size-12 rounded-full bg-[#1C3326] border border-[#355A45] flex items-center justify-center text-[#6EE7B7]">
                    {deviceStatus === "error" ? (
                      <VideoOff className="size-6 text-[#FCA5A5]" />
                    ) : (
                      <Camera className="size-6" />
                    )}
                  </div>
                  <div className="max-w-[430px] flex flex-col gap-1">
                    <p className="font-display font-bold text-[17px] text-white">
                      {deviceStatus === "error"
                        ? "Kamera RGB Belum Tersedia"
                        : "Gunakan Kamera HP (RGB)"}
                    </p>
                    <p className="text-[13px] leading-5 text-[#B9CEBF]">
                      {deviceErrorMsg ||
                        "Arahkan kamera RGB HP ke permukaan sekam untuk menjalankan pemindaian warna heuristik feses secara langsung di browser."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void startDeviceCamera()}
                      disabled={deviceStatus === "requesting"}
                      className="min-h-11 px-4 rounded-[var(--radius-md)] bg-[#2E7D4F] hover:bg-[#256B42] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 focus-ring-on-dark"
                    >
                      <Camera className="size-4" aria-hidden="true" />
                      <span>
                        {deviceStatus === "requesting"
                          ? "Meminta Izin Kamera..."
                          : deviceStatus === "error"
                            ? "Coba Lagi"
                            : "Aktifkan Kamera RGB"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSourceMode("video-kandang")}
                      className="min-h-11 px-4 rounded-[var(--radius-md)] bg-[#1A2D23] hover:bg-[#233D2F] border border-[#355543] text-[#EEF5EF] text-[13px] font-semibold cursor-pointer focus-ring-on-dark"
                    >
                      Kembali ke Video Kandang
                    </button>
                  </div>
                </div>
              )}

              {/* Connection Overlay for Rover Wi-Fi Lokal */}
              {sourceMode === "edge-rover" && !isEdgeLiveConnected && (
                <div className="absolute inset-0 z-20 bg-[#0E1712]/90 flex flex-col items-center justify-center p-4 sm:p-6 text-center gap-3 overflow-y-auto">
                  <div className="size-11 rounded-full bg-[#192F23] border border-[#325442] flex items-center justify-center">
                    <WifiOff className="size-5 text-[#FDE68A]" />
                  </div>
                  <div className="max-w-[480px] flex flex-col gap-1">
                    <p className="font-display font-bold text-[16px] text-white">
                      Koneksi Langsung Edge Rover (Wi-Fi AP Lokal)
                    </p>
                    <p className="text-[12px] leading-5 text-[#B9CEBF]">
                      {edgeProbeDetail ||
                        "Sambungkan HP langsung ke hotspot Wi-Fi BROVER-AP-7F2A (tanpa internet) untuk menerima stream RGB MJPEG /video_feed dan kendali WebSocket :81/ws."}
                    </p>
                  </div>

                  <div className="w-full max-w-[440px] flex flex-col sm:flex-row gap-2">
                    <label htmlFor="edge-rover-url" className="sr-only">
                      Alamat Endpoint Edge Rover
                    </label>
                    <input
                      id="edge-rover-url"
                      type="url"
                      value={edgeInput}
                      onChange={(e) => {
                        setEdgeInput(e.target.value);
                        if (edgeValidationError) setEdgeValidationError("");
                      }}
                      placeholder="http://192.168.4.1"
                      aria-invalid={Boolean(edgeValidationError)}
                      className="flex-1 h-11 px-3 rounded-[10px] bg-[#14231B] border border-[#365645] text-[13px] font-mono text-white placeholder:text-[#849D8D] focus:outline-none focus:border-[#6EE7B7]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleProbeEdgeRover()}
                      disabled={edgeProbeState === "probing"}
                      className="min-h-11 px-4 rounded-[10px] bg-[#2E7D4F] hover:bg-[#256B42] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 focus-ring-on-dark shrink-0"
                    >
                      <RefreshCw
                        className={`size-4 ${
                          edgeProbeState === "probing" ? "animate-spin" : ""
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {edgeProbeState === "probing"
                          ? "Menguji..."
                          : "Uji Koneksi"}
                      </span>
                    </button>
                  </div>

                  {edgeValidationError && (
                    <p
                      role="alert"
                      className="text-[12px] font-semibold text-[#FCA5A5] max-w-[440px]"
                    >
                      {edgeValidationError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#B9CEBF]">
                    <span className="px-2.5 py-1 rounded-full bg-[#172920] border border-[#2C4538]">
                      SSID: BROVER-AP-7F2A
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#172920] border border-[#2C4538]">
                      RGB MJPEG: /video_feed
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#172920] border border-[#2C4538]">
                      WS: :81/ws
                    </span>
                  </div>
                </div>
              )}

              {/* Emergency Brake Alert Overlay */}
              {deadManTripped && (
                <div
                  role="alert"
                  className="absolute inset-x-3 top-14 z-30 rounded-[14px] bg-[#3F1614]/95 border border-[#F87171] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[#FEE2E2]"
                >
                  <div className="flex items-center gap-2 text-[13px] font-bold">
                    <OctagonAlert className="size-5 text-[#FCA5A5] shrink-0" />
                    <span>
                      REM DARURAT AKTIF · Sinyal terputus &gt; 500 ms (Motor
                      0,00 m/dtk)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeadManTripped(false);
                      setHeartbeatMs(136);
                    }}
                    className="min-h-11 px-3.5 rounded-[10px] bg-pure-white text-[#7F1D1D] text-[12px] font-bold cursor-pointer focus-ring-on-dark"
                  >
                    Pulihkan &amp; Reset Rem
                  </button>
                </div>
              )}

              {/* Bottom Single-Row Telemetry HUD */}
              <div className="absolute bottom-2 sm:bottom-3 inset-x-2 sm:inset-x-3 z-20 flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 pointer-events-none">
                <div className="min-w-0 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full bg-[#0E1712]/88 border border-[#2E483A] text-[10px] sm:text-[12px] font-semibold text-[#EEF5EF] inline-flex items-center gap-1.5 max-w-[58%]">
                  <span className="shrink-0">Zona {selectedZone}</span>
                  <span>·</span>
                  <span className="truncate">RGB 45° Lantai</span>
                </div>

                <div className="shrink-0 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full bg-[#0E1712]/88 border border-[#2E483A] text-[10px] sm:text-[12px] font-mono text-[#A7F3D0] inline-flex items-center gap-1.5">
                  <span>
                    {effectiveSpeedMs.toFixed(2).replace(".", ",")} m/dtk
                  </span>
                  <span>·</span>
                  <span
                    className={
                      ultrasonicBlocked ? "text-[#FCA5A5] font-bold" : ""
                    }
                  >
                    {activeObstacleCm} cm
                  </span>
                </div>
              </div>
            </div>

            {/* INTERACTIVE PLAYBACK TIMELINE WITH CLICKABLE DETECTION DOTS (VIDEO KANDANG) */}
            {sourceMode === "video-kandang" && (
              <div className="rounded-[16px] bg-[#14231B] border border-[#263C30] p-3.5 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleDemoPlay}
                    aria-label={
                      videoPlaying ? "Jeda video kandang" : "Putar video kandang"
                    }
                    className="size-11 rounded-[12px] bg-[#2E7D4F] hover:bg-[#256B42] text-white inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-ring-on-dark"
                  >
                    {videoPlaying ? (
                      <Pause className="size-4" aria-hidden="true" />
                    ) : (
                      <Play className="size-4 ml-0.5" aria-hidden="true" />
                    )}
                  </button>

                  {/* Scrubbing Timeline + Flagged Fecal Detection Dots */}
                  <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#C8DDD0]">
                      <span className="truncate">
                        Linimasa Deteksi Feses · {demoClip.spots.length} titik
                        terdeteksi
                      </span>
                      <span className="font-mono shrink-0 text-[#A7F3D0]">
                        {formatVideoClock(videoCurrentTime)} /{" "}
                        {formatVideoClock(effectiveDuration)}
                      </span>
                    </div>

                    <div className="relative h-11 flex items-center">
                      {/* Visual Track */}
                      <div className="w-full h-2 rounded-full bg-[#0E1712] border border-[#2B4336] overflow-hidden">
                        <div
                          style={{ width: `${timelinePct}%` }}
                          className="h-full bg-[#34D399] transition-[width] duration-100"
                        />
                      </div>

                      {/* Native Range Scrubbing Input */}
                      <input
                        type="range"
                        min={0}
                        max={effectiveDuration}
                        step={0.1}
                        value={Math.min(effectiveDuration, videoCurrentTime)}
                        onChange={(e) =>
                          handleSeekToTime(Number(e.target.value))
                        }
                        aria-label="Geser posisi waktu video kandang"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />

                      {/* Clickable Colored Detection Markers (44px mobile hit box) */}
                      {demoClip.spots.map((spot) => {
                        const leftPct = Math.min(
                          96,
                          Math.max(4, (spot.timeSec / effectiveDuration) * 100)
                        );
                        const isSpotActive = activeSpot?.id === spot.id;
                        return (
                          <button
                            key={spot.id}
                            type="button"
                            onClick={() =>
                              handleSeekToTime(spot.timeSec, spot.id)
                            }
                            aria-label={`Lompat ke Titik ${spot.spotNumber} (${spot.timeLabel}): ${spot.label}`}
                            title={`Titik ${spot.spotNumber} (${spot.timeLabel}): ${spot.label}`}
                            style={{ left: `${leftPct}%` }}
                            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 size-11 sm:size-7 rounded-full flex items-center justify-center transition-transform cursor-pointer focus-ring-on-dark ${
                              isSpotActive ? "scale-125" : "hover:scale-115"
                            }`}
                          >
                            <span
                              className={`size-3 rounded-full border-2 border-[#0E1712] ${getSeverityDotBg(
                                spot.severity
                              )}`}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* SPOT REEL: TITIK TEMUAN DI VIDEO (aremyhens.fit inspired) */}
                <div className="flex flex-col gap-2 pt-1 border-t border-[#24372D]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-bold text-[#EEF5EF] inline-flex items-center gap-1.5">
                      <Crosshair
                        className="size-3.5 text-[#6EE7B7]"
                        aria-hidden="true"
                      />
                      <span>Titik Temuan di Video (Zona {selectedZone})</span>
                    </p>
                    <span className="text-[11px] text-[#B9CEBF]">
                      Ketuk titik untuk melompat ke detik video
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {demoClip.spots.map((spot) => {
                      const isActive = activeSpot?.id === spot.id;
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => handleSeekToTime(spot.timeSec, spot.id)}
                          aria-pressed={isActive}
                          className={`rounded-[12px] border p-2 text-left flex items-center gap-2.5 transition-colors cursor-pointer focus-ring-on-dark ${
                            isActive
                              ? "bg-[#1C3326] border-[#6EE7B7] text-white"
                              : "bg-[#0E1712] border-[#263C30] text-[#D1E3D6] hover:bg-[#17281F]"
                          }`}
                        >
                          <div className="relative size-14 rounded-[8px] overflow-hidden border border-[#2E483A] shrink-0 bg-[#0B120E]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={spot.cropImageSrc}
                              alt={spot.cropImageAlt}
                              width={96}
                              height={96}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-1 left-1 px-1 py-0.5 rounded-[4px] bg-[#0E1712]/88 text-[9px] font-mono font-bold text-[#EEF5EF]">
                              {spot.timeLabel}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`size-2 rounded-full shrink-0 ${getSeverityDotBg(
                                  spot.severity
                                )}`}
                                aria-hidden="true"
                              />
                              <span className="text-[11px] font-bold text-[#A7F3D0]">
                                Titik {spot.spotNumber}
                              </span>
                              <span className="text-[10px] font-mono text-[#B9CEBF] ml-auto">
                                {spot.sizePx} px
                              </span>
                            </div>
                            <p className="text-[12px] font-bold text-white truncate">
                              {spot.label}
                            </p>
                            <p className="text-[11px] text-[#B9CEBF]">
                              {spot.severity} · {Math.round(spot.confidence * 100)}%
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ZOOMED SPECIMEN & ALASAN DETEKSI PANEL */}
                {activeSpot && (
                  <div className="rounded-[14px] bg-[#0E1712] border border-[#273E31] p-3 grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3 items-center">
                    <div className="relative aspect-square sm:aspect-[4/3] w-full max-w-[140px] rounded-[10px] overflow-hidden border border-[#355644] bg-[#09100C]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeSpot.cropImageSrc}
                        alt={activeSpot.cropImageAlt}
                        width={240}
                        height={180}
                        className="w-full h-full object-cover scale-110"
                      />
                      <span
                        aria-hidden="true"
                        style={{
                          borderColor: getBoxStrokeColor(activeSpot.severity),
                        }}
                        className="absolute inset-3 rounded-[6px] border-2 pointer-events-none"
                      />
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-[4px] bg-[#0E1712]/90 text-[10px] font-mono text-[#EEF5EF]">
                        {activeSpot.sizePx} px
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${getSeverityPillStyle(
                            activeSpot.severity
                          )}`}
                        >
                          {activeSpot.severity}
                        </span>
                        <span className="text-[13px] font-bold text-white">
                          Titik {activeSpot.spotNumber}: {activeSpot.label}
                        </span>
                        <span className="text-[11px] font-mono text-[#A7F3D0]">
                          {activeSpot.timeLabel} ·{" "}
                          {Math.round(activeSpot.confidence * 100)}%
                        </span>
                      </div>
                      <p className="text-[12px] leading-5 text-[#C8DDD0]">
                        {activeSpot.reason}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <Link
                          href={`/lainnya?buka=kamus&topik=${activeSpot.dictionarySlug}`}
                          className="min-h-11 px-3 rounded-[10px] bg-[#182C21] hover:bg-[#223D2E] border border-[#2F4E3D] text-[12px] font-semibold text-[#A7F3D0] inline-flex items-center gap-1.5 transition-colors focus-ring-on-dark"
                        >
                          <span>Lihat Panduan di Kamus Feses</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {/* HONEST PUBLIC DATASET ATTRIBUTION BAR */}
                <p className="text-[11px] leading-4 text-[#B9CEBF] flex items-start gap-1.5 pt-1 border-t border-[#24372D]">
                  <Info
                    className="size-3.5 text-[#6EE7B7] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Putar ulang video dataset publik (bukan kamera aktif).
                    Sumber: PIO Broiler Dataset (Zenodo 16686320, CC BY 4.0) /
                    Wikimedia Commons (CC BY-SA 4.0). Klip aktif:{" "}
                    <strong className="text-[#EEF5EF]">
                      {demoClip.videoAttribution}
                    </strong>
                    .
                  </span>
                </p>
              </div>
            )}

            {/* Active Device Info Bar when Kamera HP (RGB) is Live */}
            {sourceMode === "kamera-perangkat" && hasLiveCamera && (
              <div className="rounded-[14px] bg-[#14231B] border border-[#294134] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="text-[#B9CEBF]">
                  Kamera RGB perangkat aktif · {liveBoxes.length} kandidat area
                  feses pada frame langsung.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    stopDeviceCamera();
                    setDeviceStatus("idle");
                  }}
                  className="min-h-11 px-3 rounded-[10px] bg-[#22392D] hover:bg-[#2C4A3B] text-[#EEF5EF] font-semibold cursor-pointer focus-ring-on-dark"
                >
                  Matikan Kamera
                </button>
              </div>
            )}

            {/* Active Edge Stream Info Bar when Edge Rover is Connected */}
            {isEdgeLiveConnected && validEdgeUrl && (
              <div className="rounded-[14px] bg-[#14231B] border border-[#294134] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                <span className="text-[#A7F3D0] inline-flex items-center gap-2">
                  <Wifi className="size-4 shrink-0" aria-hidden="true" />
                  <span>{edgeProbeDetail}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEdgeProbeState("idle");
                    setEdgeStreamError(false);
                  }}
                  className="min-h-11 px-3 rounded-[10px] bg-[#22392D] hover:bg-[#2C4A3B] text-[#EEF5EF] font-semibold cursor-pointer focus-ring-on-dark"
                >
                  Atur Ulang IP
                </button>
              </div>
            )}

            {/* PRIMARY ACTION CARD: ANALISIS DETAIL FESES (5 FRAME) */}
            <div className="rounded-[16px] bg-[#14231B] border border-[#263C30] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-white flex items-center gap-2">
                  <Camera
                    className="size-4 text-[#6EE7B7] shrink-0"
                    aria-hidden="true"
                  />
                  <span>Analisis Detail Feses (5 Frame)</span>
                </p>
                <p className="text-[12px] text-[#B9CEBF] mt-0.5">
                  Rover berhenti sejenak, nyalakan LED 5000K, ambil 5 frame RGB
                  beruntun untuk konsensus mayoritas sebelum disimpan ke Daftar
                  Temuan.
                </p>
                {fiveFrameDisabledReason && (
                  <p className="text-[11px] leading-4 text-[#FDE68A] mt-1">
                    {fiveFrameDisabledReason}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleStartFiveFrameAnalysis}
                disabled={frameAnalyzing || !canRunFiveFrame}
                className="min-h-11 px-4 rounded-[12px] bg-[#2E7D4F] hover:bg-[#256B42] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-ring-on-dark shrink-0"
              >
                <Camera className="size-4" aria-hidden="true" />
                <span>
                  {frameAnalyzing
                    ? `Mengambil Frame ${frameProgress}/5...`
                    : "Analisis Detail Feses (5 Frame)"}
                </span>
              </button>
            </div>

            {/* LIVE MICROCLIMATE / THI / NH3 STRIP */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-[14px] bg-[#14231B] border border-[#24372D] p-3">
                <p className="text-[11px] font-semibold text-[#A7C2B0] flex items-center gap-1.5">
                  <Thermometer
                    className="size-3.5 text-[#FDE68A]"
                    aria-hidden="true"
                  />
                  <span>Suhu SHT31 ({selectedZone})</span>
                </p>
                <p className="font-display font-bold text-[20px] text-white mt-1">
                  {liveTempC.toFixed(1).replace(".", ",")} °C
                </p>
                <p className="text-[11px] text-[#B9CEBF]">
                  {ageStandard
                    ? `Target ${ageStandard.minTempC.toFixed(0)}-${ageStandard.maxTempC.toFixed(0)} °C`
                    : "Standar umur"}
                </p>
              </div>

              <div className="rounded-[14px] bg-[#14231B] border border-[#24372D] p-3">
                <p className="text-[11px] font-semibold text-[#A7C2B0] flex items-center gap-1.5">
                  <Activity
                    className="size-3.5 text-[#6EE7B7]"
                    aria-hidden="true"
                  />
                  <span>Indeks THI</span>
                </p>
                <p className="font-display font-bold text-[20px] text-white mt-1">
                  {liveThi.toFixed(1).replace(".", ",")}
                </p>
                <p
                  className={`text-[11px] font-semibold ${
                    liveThiInfo.status === "Bahaya"
                      ? "text-[#FCA5A5]"
                      : liveThiInfo.status === "Waspada"
                        ? "text-[#FDE68A]"
                        : "text-[#86EFAC]"
                  }`}
                >
                  {liveThiInfo.status} · RH {liveHumidityPct}%
                </p>
              </div>

              <div className="rounded-[14px] bg-[#14231B] border border-[#24372D] p-3">
                <p className="text-[11px] font-semibold text-[#A7C2B0] flex items-center gap-1.5">
                  <Wind
                    className="size-3.5 text-[#B9CEBF]"
                    aria-hidden="true"
                  />
                  <span>Tren Gas NH3</span>
                </p>
                <p className="font-display font-bold text-[15px] leading-6 text-white mt-1.5">
                  {liveAmmonia}
                </p>
                <p className="text-[11px] text-[#B9CEBF]">
                  Tren kualitatif SEN0567
                </p>
              </div>

              <div className="rounded-[14px] bg-[#14231B] border border-[#24372D] p-3">
                <p className="text-[11px] font-semibold text-[#A7C2B0] flex items-center gap-1.5">
                  <BatteryCharging
                    className="size-3.5 text-[#6EE7B7]"
                    aria-hidden="true"
                  />
                  <span>Baterai Rover</span>
                </p>
                <p className="font-display font-bold text-[20px] text-white mt-1">
                  {activeBarn.deviceBattery ?? 84}%
                </p>
                <p className="text-[11px] text-[#B9CEBF]">
                  {activeBarn.deviceId ?? "BROVER-7F2A"}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: JOYSTICK, LED 5000K, DEAD-MAN'S SWITCH, ULTRASONIC, ZONE SELECTOR */}
          <div className="flex flex-col gap-4">
            {/* VIRTUAL JOYSTICK + VELOCITY LIMIT */}
            <div className="rounded-[18px] bg-[#14231B] border border-[#263C30] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-bold text-white flex items-center gap-1.5">
                    <Compass
                      className="size-4 text-[#6EE7B7]"
                      aria-hidden="true"
                    />
                    <span>Kendali Laju Rover</span>
                  </p>
                  <p className="text-[11px] text-[#B9CEBF]">
                    Batas aman &lt;= 0,10 m/dtk · Geser pad, WASD, atau panah
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#1C3326] text-[#A7F3D0] text-[11px] font-mono font-bold shrink-0">
                  {effectiveSpeedMs.toFixed(2).replace(".", ",")} m/dtk
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div
                  ref={joystickPadRef}
                  tabIndex={0}
                  role="application"
                  aria-label="Joystick kendali rover batas 0,10 meter per detik. Fokuskan untuk menggunakan tombol panah."
                  onPointerDown={handleJoystickPointerDown}
                  onPointerMove={handleJoystickPointerMove}
                  onPointerUp={handleJoystickPointerUp}
                  onPointerCancel={handleJoystickPointerUp}
                  className={`relative size-36 rounded-full bg-[#0E1712] border-2 border-[#2F4D3D] flex items-center justify-center touch-none select-none shrink-0 focus-ring-on-dark ${
                    motionLocked
                      ? "opacity-45 cursor-not-allowed"
                      : "cursor-grab active:cursor-grabbing"
                  }`}
                >
                  <span className="absolute top-2 text-[10px] font-bold text-[#9CB8A6]">
                    W
                  </span>
                  <span className="absolute bottom-2 text-[10px] font-bold text-[#9CB8A6]">
                    S
                  </span>
                  <span className="absolute left-2.5 text-[10px] font-bold text-[#9CB8A6]">
                    A
                  </span>
                  <span className="absolute right-2.5 text-[10px] font-bold text-[#9CB8A6]">
                    D
                  </span>
                  <div className="size-16 rounded-full border border-dashed border-[#2C4738]" />
                  <div
                    style={{
                      transform: `translate(${joystick.x * 42}px, ${joystick.y * 42}px)`,
                    }}
                    className="size-11 rounded-full bg-[#2E7D4F] border-2 border-[#86EFAC] shadow-md transition-transform duration-75"
                  />
                </div>

                {/* Live Motion Status + Fixed RGB 45° Camera Readout + LED 5000K */}
                <div className="flex-1 flex flex-col gap-2 min-w-0">
                  <div className="rounded-[12px] bg-[#0E1712] border border-[#24372D] px-3 py-2">
                    <p className="text-[11px] text-[#A7C2B0]">Status gerak</p>
                    <p className="text-[13px] font-bold text-white truncate">
                      {directionLabel}
                    </p>
                  </div>

                  <div className="rounded-[12px] bg-[#0E1712] border border-[#24372D] px-3 py-2">
                    <p className="text-[11px] text-[#A7C2B0]">Sudut kamera</p>
                    <p className="text-[12px] font-bold text-[#6EE7B7] truncate">
                      Kamera RGB 45° Lantai
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setLedOn((v) => !v)}
                    aria-pressed={ledOn}
                    className={`min-h-11 px-3 rounded-[12px] border text-left flex items-center justify-between gap-2 text-[12px] font-semibold cursor-pointer focus-ring-on-dark ${
                      ledOn
                        ? "bg-[#3A2D18] border-[#B8894F] text-[#FDE68A]"
                        : "bg-[#1C3025] border-[#31503F] text-[#B9CEBF]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Lightbulb className="size-3.5" aria-hidden="true" />
                      <span>LED 5000K</span>
                    </span>
                    <span>{ledOn ? "NYALA" : "MATI"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* DEAD-MAN'S SWITCH (500 ms) + ULTRASONIC ANTI-COLLISION */}
            <div className="rounded-[18px] bg-[#14231B] border border-[#263C30] p-4 flex flex-col gap-3.5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-white inline-flex items-center gap-1.5">
                    {deadManTripped ? (
                      <ShieldAlert className="size-4 text-[#FCA5A5]" />
                    ) : (
                      <ShieldCheck className="size-4 text-[#6EE7B7]" />
                    )}
                    <span>Dead-Man&apos;s Switch (500 ms)</span>
                  </span>
                  <span
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      deadManTripped
                        ? "bg-[#3F1614] text-[#FCA5A5]"
                        : "bg-[#153725] text-[#86EFAC]"
                    }`}
                  >
                    {deadManTripped ? "> 500 ms" : `${heartbeatMs} ms`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (deadManTripped) {
                      setDeadManTripped(false);
                      setHeartbeatMs(138);
                    } else {
                      setDeadManTripped(true);
                      setJoystick({ x: 0, y: 0 });
                    }
                  }}
                  className={`min-h-11 px-3.5 rounded-[12px] text-[12px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-ring-on-dark ${
                    deadManTripped
                      ? "bg-[#2E7D4F] hover:bg-[#256B42] text-white"
                      : "bg-[#3F1614] hover:bg-[#57201D] border border-[#7F2E29] text-[#FECACA]"
                  }`}
                >
                  <AlertTriangle className="size-4" aria-hidden="true" />
                  <span>
                    {deadManTripped
                      ? "Pulihkan Koneksi & Reset Rem"
                      : "Uji Putus Sinyal (> 500 ms)"}
                  </span>
                </button>
              </div>

              <div className="border-t border-[#24372D]" />

              {/* Ultrasonic Anti-Collision */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <Radar
                      className="size-4 text-[#6EE7B7]"
                      aria-hidden="true"
                    />
                    <span>Sensor Ultrasonik Depan</span>
                  </span>
                  <span
                    className={`font-mono font-bold ${
                      ultrasonicBlocked ? "text-[#FCA5A5]" : "text-[#86EFAC]"
                    }`}
                  >
                    {activeObstacleCm} cm
                  </span>
                </div>

                <div className="relative h-3 rounded-full bg-[#0E1712] border border-[#24372D] overflow-hidden">
                  <div
                    style={{
                      width: `${Math.min(100, Math.round((activeObstacleCm / 120) * 100))}%`,
                    }}
                    className={`h-full transition-all duration-150 ${
                      ultrasonicBlocked
                        ? "bg-[#F87171]"
                        : activeObstacleCm < 35
                          ? "bg-[#F59E0B]"
                          : "bg-[#34D399]"
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    style={{ left: "12.5%" }}
                    className="absolute inset-y-0 w-0.5 bg-white/85"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[#B9CEBF]">
                  <span>
                    {ultrasonicBlocked
                      ? "Auto-Stop aktif (< 15 cm): gerak maju dikunci."
                      : "Batas Auto-Stop < 15 cm · Jalur aman."}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setObstacleOverrideCm((cur) => (cur === 12 ? null : 12))
                    }
                    className="min-h-11 px-2.5 rounded-[8px] text-[#FDE68A] hover:bg-[#1E3328] font-semibold cursor-pointer focus-ring-on-dark shrink-0"
                  >
                    {obstacleOverrideCm === 12 ? "Reset Jarak" : "Uji 12 cm"}
                  </button>
                </div>
              </div>
            </div>

            {/* ZONE SELECTOR (A-H) */}
            <div className="rounded-[18px] bg-[#14231B] border border-[#263C30] p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-bold text-white inline-flex items-center gap-1.5">
                  <Gauge
                    className="size-4 text-[#6EE7B7]"
                    aria-hidden="true"
                  />
                  <span>Pilih Zona ({activeBarn.name})</span>
                </p>
                <span className="text-[11px] text-[#B9CEBF]">
                  {zoneList.length} petak
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {zoneList.map((z) => {
                  const active = z.code === selectedZone;
                  const dotColor =
                    z.status === "Bahaya"
                      ? "bg-[#F87171]"
                      : z.status === "Waspada"
                        ? "bg-[#F59E0B]"
                        : "bg-[#34D399]";
                  return (
                    <button
                      key={z.code}
                      type="button"
                      onClick={() => {
                        setSelectedZone(z.code);
                        setManualSpotId(null);
                        setObstacleOverrideCm(null);
                      }}
                      aria-pressed={active}
                      className={`min-h-11 rounded-[10px] border text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-ring-on-dark ${
                        active
                          ? "bg-[#2E7D4F] border-[#86EFAC] text-white"
                          : "bg-[#0E1712] border-[#263C30] text-[#D1E3D6] hover:bg-[#1A2D23]"
                      }`}
                    >
                      <span
                        className={`size-2 rounded-full ${dotColor}`}
                        aria-hidden="true"
                      />
                      <span>{z.code}</span>
                    </button>
                  );
                })}
              </div>
              {activeZoneTelemetry && (
                <p className="text-[11px] leading-4 text-[#C8DDD0] pt-1 border-t border-[#24372D]">
                  <strong className="text-white">
                    Zona {activeZoneTelemetry.code}:
                  </strong>{" "}
                  {activeZoneTelemetry.fecalStatus} (
                  {activeZoneTelemetry.fecalCandidates} kandidat) ·{" "}
                  {activeZoneTelemetry.laneLabel}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* RESULT CARD: ANALISIS DETAIL FESES (5 FRAME) */}
      {frameResult && (
        <section
          aria-label="Hasil Analisis Detail Feses 5 Frame"
          className="rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col gap-4 elevation-card"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                Hasil Verifikasi Feses 5 Frame · Zona {frameResult.zone} ·{" "}
                {frameResult.capturedAt}
              </p>
              <h2 className="font-display font-bold text-[20px] text-[var(--text-primary)] mt-0.5">
                Analisis Detail Feses (5 Frame): {frameResult.frameConsensus}
              </h2>
            </div>
            <StatusBadge status={frameResult.status} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4 items-start">
            <div className="relative rounded-[14px] overflow-hidden border border-[var(--border-subtle)] bg-[#0E1712] aspect-video">
              {frameResult.imageSrc ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={frameResult.imageSrc}
                    alt={frameResult.imageAlt}
                    width={640}
                    height={360}
                    className="w-full h-full object-cover"
                  />
                  {frameResult.boxes.slice(0, 3).map((box) => (
                    <span
                      key={box.id}
                      aria-hidden="true"
                      style={{
                        left: `${box.xPct}%`,
                        top: `${box.yPct}%`,
                        width: `${box.wPct}%`,
                        height: `${box.hPct}%`,
                        borderColor: getBoxStrokeColor(box.severity),
                      }}
                      className="absolute border-2 rounded-[5px] pointer-events-none"
                    />
                  ))}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[12px] text-[#B9CEBF] p-3 text-center">
                  Snapshot gambar tidak tersedia
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {frameResult.frameMatches.map((matched, idx) => (
                  <span
                    key={idx}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold border ${
                      matched
                        ? "bg-[var(--bg-brand-subtle)] border-[var(--border-brand)]/40 text-[var(--text-brand)]"
                        : "bg-[var(--bg-subtle)] border-[var(--border-default)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Frame #{idx + 1} · {matched ? "Terverifikasi" : "Variasi sudut"}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {frameResult.boxes.length > 0 ? (
                  frameResult.boxes.map((box) => (
                    <div
                      key={box.id}
                      className="rounded-[12px] bg-[var(--bg-subtle)] px-3 py-2 text-[12px]"
                    >
                      <span className="font-bold text-[var(--text-primary)]">
                        {box.label}
                      </span>{" "}
                      <span className="text-[var(--text-secondary)]">
                        · {Math.round(box.confidence * 100)}% ({box.modelClass})
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-[13px] text-[var(--text-secondary)]">
                    Tidak ada kandidat feses abnormal menonjol pada 5 frame
                    terakhir.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[12px] text-[var(--text-secondary)]">
                  Skrining visual feses awal, bukan diagnosis medis. Konfirmasi
                  tindakan bersama dokter hewan.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="Primary"
                    disabled={frameResult.saved}
                    leftIcon={<Save className="size-4" />}
                    onClick={handleSaveFrameToFindings}
                  >
                    {frameResult.saved
                      ? "Tersimpan di Temuan"
                      : "Simpan ke Daftar Temuan"}
                  </Button>
                  {frameResult.saved && (
                    <Link
                      href="/temuan"
                      className="min-h-11 px-4 rounded-[var(--radius-md)] border border-[var(--border-strong)] text-[13px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] inline-flex items-center"
                    >
                      Buka Temuan
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
