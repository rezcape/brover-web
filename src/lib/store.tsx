"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { RiskStatus } from "@/components/ui/primitives";
import {
  type AiCaptureMeta,
  type BoundingBox,
  computeThi,
  getDemoClipForZone,
  normalizeValidHttpUrl,
} from "@/lib/brover-ai";

export type HouseType = "Open house" | "Closed house";
export type BroilerStrain = "Cobb 500" | "Ross 308";
export type ThermalFit =
  | "Terlalu Dingin"
  | "Sesuai Standar Umur"
  | "Terlalu Panas";

export type AgeStandardTarget = {
  phase: "Brooding" | "Grower" | "Finisher";
  feedType: "Pre-Starter" | "Starter" | "Finisher";
  minTempC: number;
  maxTempC: number;
  minRhPct: number;
  maxRhPct: number;
  targetWeightG: number;
};

/**
 * Official Cobb 500 & Ross 308 Broiler Management Guide Temperature, RH, & Weight Targets
 * (Peer-reviewed & official strain handbooks, without arbitrary 0-100 health score).
 */
export function getStrainStandardByAge(
  day: number,
  strain: BroilerStrain = "Cobb 500"
): AgeStandardTarget {
  const isRoss = strain === "Ross 308";
  if (day <= 7) {
    return {
      phase: "Brooding",
      feedType: "Pre-Starter",
      minTempC: isRoss ? 30.0 : 31.0,
      maxTempC: isRoss ? 32.5 : 33.0,
      minRhPct: 50,
      maxRhPct: 65,
      targetWeightG: isRoss ? 189 : 185,
    };
  }
  if (day <= 14) {
    return {
      phase: "Brooding",
      feedType: "Starter",
      minTempC: isRoss ? 28.0 : 28.5,
      maxTempC: isRoss ? 30.0 : 30.5,
      minRhPct: 55,
      maxRhPct: 68,
      targetWeightG: isRoss ? 480 : 465,
    };
  }
  if (day <= 21) {
    return {
      phase: "Grower",
      feedType: "Starter",
      minTempC: isRoss ? 25.5 : 26.0,
      maxTempC: isRoss ? 27.5 : 28.0,
      minRhPct: 55,
      maxRhPct: 70,
      targetWeightG: isRoss ? 959 : 925,
    };
  }
  if (day <= 28) {
    return {
      phase: "Finisher",
      feedType: "Finisher",
      minTempC: 23.0,
      maxTempC: 25.5,
      minRhPct: 55,
      maxRhPct: 70,
      targetWeightG: isRoss ? 1576 : 1520,
    };
  }
  return {
    phase: "Finisher",
    feedType: "Finisher",
    minTempC: 20.5,
    maxTempC: 23.5,
    minRhPct: 55,
    maxRhPct: 70,
    targetWeightG: isRoss ? 2283 : 2210,
  };
}

export function evaluateThermalFit(
  tempC: number,
  target: AgeStandardTarget
): ThermalFit {
  if (tempC < target.minTempC) return "Terlalu Dingin";
  if (tempC > target.maxTempC) return "Terlalu Panas";
  return "Sesuai Standar Umur";
}

export type ZoneTelemetry = {
  code: string;
  laneLabel: string;
  status: RiskStatus;
  thermalFit: ThermalFit;
  tempC: number;
  humidityPct: number;
  thi: number;
  ammoniaTrend: "Stabil" | "Cenderung naik" | "Lonjakan tinggi";
  fecalStatus: "Kandidat Berdarah" | "Feses Encer / Lembap" | "Feses Normal";
  fecalCandidates: number;
  demoVideoSrc: string;
  note: string;
  checkedAt: string;
};

export type SanitationChecklist = {
  brushedLitter: boolean;
  sprayedDisinfectant: boolean;
  driedBeforeDock: boolean;
  completedAt: string | null;
};

export type DailyAbkNote = {
  depletionBirds: number;
  sampledWeightG: number;
  feedKgToday: number;
  fcrEstimate: number;
};

export type BarnProfile = {
  id: string;
  name: string;
  location: string;
  houseType: HouseType;
  strain: BroilerStrain;
  birdCount: number;
  docEntryDate: string; // YYYY-MM-DD
  rows: number;
  cols: number;
  deviceId: string | null;
  deviceBattery: number | null;
  lastSyncedAt: string | null;
  sampledPoints: number;
  hasSyncedData: boolean;
  sanitation: SanitationChecklist;
  abkNote: DailyAbkNote;
};

export type UserProfile = {
  name: string;
  email: string;
  authMethod: "google" | "email";
};

export type VetContact = {
  name: string;
  whatsapp: string;
};

export type NotificationPrefs = {
  bahayaPush: boolean;
  cuacaPagi: boolean;
  waspadaInAppOnly: boolean;
};

export type FindingBucket = "perlu-dicek" | "dicatat" | "selesai";
export type FindingValidation = "belum" | "akan-dicek" | "normal" | "dilaporkan";

export type SensorKey =
  | "fecalCamera"
  | "tempHumidity"
  | "ammoniaGas"
  | "floodLed";

export type SensorSuiteState = {
  fecalCamera: boolean;
  tempHumidity: boolean;
  ammoniaGas: boolean;
  floodLed: boolean;
};

export type FindingItem = {
  id: string;
  barnId: string;
  zone: string;
  distanceLabel: string;
  time: string;
  title: string;
  shortMeta: string;
  evidenceSummary: string;
  status: RiskStatus;
  bucket: FindingBucket;
  validation: FindingValidation;
  photoCount: number;
  visualKind: "feses-merah" | "sekam-lembap" | "feses-hijau" | "feses-normal";
  tempC: number;
  humidityPct: number;
  steps: string[];
  dictionarySlug: string;
  dictionaryLabel: string;
  aiMeta: AiCaptureMeta;
};

type DraftBarnInput = Omit<
  BarnProfile,
  "id" | "sampledPoints" | "hasSyncedData" | "sanitation" | "abkNote"
>;

type BroverState = {
  hydrated: boolean;
  theme: "light" | "dark";
  user: UserProfile | null;
  barns: BarnProfile[];
  activeBarnId: string;
  draftBarn: DraftBarnInput;
  offlineSimulated: boolean;
  sensors: SensorSuiteState;
  findings: FindingItem[];
  vetContact: VetContact | null;
  notificationPrefs: NotificationPrefs;
  activeLearningCount: number;
  offlineQueueCount: number;
  edgeEndpointUrl: string;
};

type BroverContextValue = BroverState & {
  toggleTheme: () => void;
  toggleSensor: (key: SensorKey) => void;
  setAllSensors: (enabled: boolean) => void;
  login: (user: UserProfile) => void;
  logout: () => void;
  updateDraftBarn: (patch: Partial<DraftBarnInput>) => void;
  finalizeSetupBarn: (
    device?: { id: string; battery: number } | null
  ) => BarnProfile;
  connectDeviceToActiveBarn: (device: { id: string; battery: number }) => void;
  completeRoverSync: () => void;
  toggleEmptyDemoState: () => void;
  toggleSanitationStep: (
    step: "brushedLitter" | "sprayedDisinfectant" | "driedBeforeDock"
  ) => void;
  updateAbkNote: (patch: Partial<DailyAbkNote>) => void;
  setActiveBarnId: (id: string) => void;
  setOfflineSimulated: (offline: boolean) => void;
  updateFinding: (
    id: string,
    patch: Partial<Pick<FindingItem, "bucket" | "validation">>
  ) => void;
  addFinding: (finding: FindingItem) => void;
  setEdgeEndpointUrl: (url: string) => void;
  saveVetContact: (contact: VetContact) => void;
  updateBarn: (
    id: string,
    patch: Partial<
      Pick<
        BarnProfile,
        "name" | "location" | "birdCount" | "docEntryDate" | "strain" | "houseType"
      >
    >
  ) => void;
  deleteBarn: (id: string) => void;
  updateNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
};

const STORAGE_KEY = "brover_asprak_pwa_v5";
const LEGACY_STORAGE_KEY = "brover_asprak_pwa_v4";
const DEFAULT_EDGE_URL = "http://192.168.4.1";
const PIO_ATTRIBUTION = "PIO Broiler Dataset · Zenodo 16686320 · CC BY 4.0";

const DEFAULT_SENSORS: SensorSuiteState = {
  fecalCamera: true,
  tempHumidity: true,
  ammoniaGas: true,
  floodLed: true,
};

// Deterministic static ISO defaults for SSR/hydration parity (shifted relative to client clock only post-hydration when localStorage is empty)
const STATIC_DEFAULT_DOC_A = "2026-11-10";
const STATIC_DEFAULT_DOC_B = "2026-11-17";
const STATIC_DEFAULT_DOC_DRAFT = "2026-11-14";

function getRelativeDocDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_BARN: BarnProfile = {
  id: "kandang-a",
  name: "Kandang A",
  location: "Ciampea, Bogor",
  houseType: "Closed house",
  strain: "Cobb 500",
  birdCount: 5000,
  docEntryDate: STATIC_DEFAULT_DOC_A,
  rows: 2,
  cols: 4,
  deviceId: "BROVER-7F2A",
  deviceBattery: 84,
  lastSyncedAt: "07.42",
  sampledPoints: 12,
  hasSyncedData: true,
  sanitation: {
    brushedLitter: true,
    sprayedDisinfectant: false,
    driedBeforeDock: false,
    completedAt: null,
  },
  abkNote: {
    depletionBirds: 4,
    sampledWeightG: 760,
    feedKgToday: 410,
    fcrEstimate: 1.34,
  },
};

const SECOND_BARN: BarnProfile = {
  id: "kandang-b",
  name: "Kandang B (Lembah)",
  location: "Dramaga, Bogor",
  houseType: "Open house",
  strain: "Ross 308",
  birdCount: 3200,
  docEntryDate: STATIC_DEFAULT_DOC_B,
  rows: 2,
  cols: 3,
  deviceId: "BROVER-4C9E",
  deviceBattery: 91,
  lastSyncedAt: "06.55",
  sampledPoints: 9,
  hasSyncedData: true,
  sanitation: {
    brushedLitter: true,
    sprayedDisinfectant: true,
    driedBeforeDock: true,
    completedAt: "07.05",
  },
  abkNote: {
    depletionBirds: 2,
    sampledWeightG: 355,
    feedKgToday: 165,
    fcrEstimate: 1.18,
  },
};

const INITIAL_DRAFT: DraftBarnInput = {
  name: "",
  location: "",
  houseType: "Closed house",
  strain: "Cobb 500",
  birdCount: 5000,
  docEntryDate: STATIC_DEFAULT_DOC_DRAFT,
  rows: 2,
  cols: 4,
  deviceId: null,
  deviceBattery: null,
  lastSyncedAt: null,
};

const DEFAULT_FINDINGS: FindingItem[] = [
  {
    id: "temuan-b1",
    barnId: "kandang-a",
    zone: "B",
    distanceLabel: "sekitar 12 m dari pintu",
    time: "07.31",
    title: "Kandidat kotoran berdarah (Koksidiosis)",
    shortMeta: "2 titik kemerahan · menit 0:03 & 0:07",
    evidenceSummary:
      "Terlihat 2 titik kotoran kemerahan berdekatan di lantai sekam jalur tengah pada kamera RGB 45° (konsisten pada 4/5 frame LED 5000K).",
    status: "Bahaya",
    bucket: "perlu-dicek",
    validation: "belum",
    photoCount: 3,
    visualKind: "feses-merah",
    tempC: 31.8,
    humidityPct: 86,
    steps: [
      "Periksa lantai sekam dalam radius 2 sampai 3 meter di Zona B untuk memastikan bercak kemerahan",
      "Amati apakah ada titik kotoran berdarah baru di sekitar jalur pakan dan minum",
      "Pisahkan ayam yang tampak lemah ke petak karantina dan koordinasikan dengan dokter hewan",
    ],
    dictionarySlug: "koksidiosis",
    dictionaryLabel: "Koksidiosis (Berak Darah)",
    aiMeta: {
      captureSource: "video-kandang",
      modelName: "YOLO11-Nano INT8 · CV Feses RGB",
      frameConsensus: "4/5 frame konsisten",
      led5000kOn: true,
      cameraAngleLabel: "Kamera RGB 45° Lantai",
      imageSrc: "/captures/feses-koksidiosis.png",
      imageAlt:
        "Foto kamera RGB 45 derajat lantai sekam Zona B menampilkan kandidat kotoran kemerahan di bawah lampu LED 5000K",
      videoSrc: "/videos/pio-zona-b.mp4",
      videoTimestampSec: 3,
      videoAttribution: PIO_ATTRIBUTION,
      boxes: [
        {
          id: "b1-box-1",
          label: "Kandidat Koksidiosis",
          modelClass: "fecal_blood_spot",
          confidence: 0.91,
          xPct: 24,
          yPct: 31,
          wPct: 12,
          hPct: 15,
          severity: "Bahaya",
        },
        {
          id: "b1-box-2",
          label: "Feses Kemerahan",
          modelClass: "fecal_blood_spot",
          confidence: 0.87,
          xPct: 28,
          yPct: 70,
          wPct: 11,
          hPct: 14,
          severity: "Bahaya",
        },
      ],
    },
  },
  {
    id: "temuan-b2",
    barnId: "kandang-a",
    zone: "B",
    distanceLabel: "jalur tengah dekat tempat minum",
    time: "07.38",
    title: "Kandidat feses kehijauan encer (Indikasi ND / Pencernaan)",
    shortMeta: "rona hijau gelap · menit 0:09",
    evidenceSummary:
      "Terdeteksi bercak feses kehijauan encer di tepi sekam jalur tengah Zona B pada kamera RGB 45° dengan pencahayaan LED 5000K (4/5 frame konsisten).",
    status: "Bahaya",
    bucket: "perlu-dicek",
    validation: "belum",
    photoCount: 2,
    visualKind: "feses-hijau",
    tempC: 31.8,
    humidityPct: 86,
    steps: [
      "Periksa langsung warna dan konsistensi feses kehijauan di lantai Zona B",
      "Amati nafsu makan dan konsumsi air minum ayam di sekitar jalur tengah",
      "Segera laporkan ringkasan temuan feses ke dokter hewan untuk tindak lanjut",
    ],
    dictionarySlug: "nd",
    dictionaryLabel: "Feses Kehijauan (Indikasi ND / Pencernaan)",
    aiMeta: {
      captureSource: "video-kandang",
      modelName: "YOLO11-Nano INT8 · CV Feses RGB",
      frameConsensus: "4/5 frame konsisten",
      led5000kOn: true,
      cameraAngleLabel: "Kamera RGB 45° Lantai",
      imageSrc: "/captures/sekam-lembap.png",
      imageAlt:
        "Foto kamera RGB 45 derajat lantai sekam Zona B menampilkan kandidat feses kehijauan encer di tepi sekam",
      videoSrc: "/videos/pio-zona-b.mp4",
      videoTimestampSec: 9,
      videoAttribution: PIO_ATTRIBUTION,
      boxes: [
        {
          id: "b2-box-1",
          label: "Kandidat Feses Kehijauan",
          modelClass: "fecal_green_candidate",
          confidence: 0.83,
          xPct: 60,
          yPct: 27,
          wPct: 11,
          hPct: 14,
          severity: "Bahaya",
        },
      ],
    },
  },
  {
    id: "temuan-f1",
    barnId: "kandang-a",
    zone: "F",
    distanceLabel: "bawah jalur minum nipple",
    time: "07.36",
    title: "Sekam lembap & kandidat kotoran cair",
    shortMeta: "2 titik bawah jalur minum · menit 0:04",
    evidenceSummary:
      "Sekam di bawah jalur nipple drinker tampak basah dan menggumpal sepanjang sekitar 1 meter, disertai kandidat feses cair di sekitarnya.",
    status: "Waspada",
    bucket: "dicatat",
    validation: "belum",
    photoCount: 2,
    visualKind: "sekam-lembap",
    tempC: 29.2,
    humidityPct: 82,
    steps: [
      "Periksa apakah ada tetesan air minum yang bocor di jalur nipple Zona F",
      "Taburkan sekam kering baru di bagian yang basah dan menggumpal",
      "Aduk ringan permukaan sekam supaya tidak memicu lonjakan tren NH3",
    ],
    dictionarySlug: "kolibasilosis",
    dictionaryLabel: "Diare & Sekam Lembap",
    aiMeta: {
      captureSource: "video-kandang",
      modelName: "YOLO11-Nano INT8 · CV Feses RGB",
      frameConsensus: "4/5 frame konsisten",
      led5000kOn: true,
      cameraAngleLabel: "Kamera RGB 45° Lantai",
      imageSrc: "/captures/sekam-lembap.png",
      imageAlt:
        "Foto kamera RGB 45 derajat lantai Zona F menampilkan sekam basah gelap dan menggumpal di bawah jalur minum nipple",
      videoSrc: "/videos/pio-zona-f.mp4",
      videoTimestampSec: 4,
      videoAttribution: PIO_ATTRIBUTION,
      boxes: [
        {
          id: "f1-box-1",
          label: "Sekam Menggumpal Lembap",
          modelClass: "wet_clumped_litter",
          confidence: 0.87,
          xPct: 18,
          yPct: 40,
          wPct: 14,
          hPct: 18,
          severity: "Waspada",
        },
        {
          id: "f1-box-2",
          label: "Kandidat Feses Cair",
          modelClass: "fecal_watery_candidate",
          confidence: 0.81,
          xPct: 34,
          yPct: 74,
          wPct: 14,
          hPct: 16,
          severity: "Waspada",
        },
      ],
    },
  },
  {
    id: "temuan-kb-c1",
    barnId: "kandang-b",
    zone: "C",
    distanceLabel: "sisi timur dekat jalur minum",
    time: "06.51",
    title: "Sekam agak lembap & feses encer lokal",
    shortMeta: "kelembapan 74% · menit 0:08",
    evidenceSummary:
      "Bercak sekam lembap lokal disertai kandidat feses encer di dekat tempat minum Zona C Kandang B.",
    status: "Waspada",
    bucket: "dicatat",
    validation: "belum",
    photoCount: 2,
    visualKind: "sekam-lembap",
    tempC: 30.6,
    humidityPct: 74,
    steps: [
      "Periksa kestabilan ketinggian dan tekanan air di tempat minum Zona C",
      "Tambahkan lapisan sekam kering tipis di bagian lantai yang lembap",
      "Jaga bukaan tirai atas agar suhu brooding tetap 28,0 sampai 30,0 °C",
    ],
    dictionarySlug: "kolibasilosis",
    dictionaryLabel: "Diare & Sekam Lembap",
    aiMeta: {
      captureSource: "video-kandang",
      modelName: "YOLO11-Nano INT8 · CV Feses RGB",
      frameConsensus: "4/5 frame konsisten",
      led5000kOn: true,
      cameraAngleLabel: "Kamera RGB 45° Lantai",
      imageSrc: "/captures/sekam-lembap.png",
      imageAlt:
        "Foto kamera RGB 45 derajat lantai sekam Zona C Kandang B menampilkan bercak sekam agak lembap di bawah jalur minum",
      videoSrc: "/videos/pio-zona-f.mp4",
      videoTimestampSec: 8,
      videoAttribution: PIO_ATTRIBUTION,
      boxes: [
        {
          id: "kbc1-box-1",
          label: "Feses Encer Ringan",
          modelClass: "fecal_watery_candidate",
          confidence: 0.8,
          xPct: 30,
          yPct: 48,
          wPct: 14,
          hPct: 16,
          severity: "Waspada",
        },
      ],
    },
  },
];

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  bahayaPush: true,
  cuacaPagi: true,
  waspadaInAppOnly: true,
};

const VALID_FECAL_CLASSES = new Set<BoundingBox["modelClass"]>([
  "fecal_blood_spot",
  "fecal_watery_candidate",
  "fecal_green_candidate",
  "wet_clumped_litter",
  "fecal_normal",
]);

const VALID_VISUAL_KINDS = new Set<FindingItem["visualKind"]>([
  "feses-merah",
  "sekam-lembap",
  "feses-hijau",
  "feses-normal",
]);

const VALID_DICT_SLUGS = new Set([
  "koksidiosis",
  "kolibasilosis",
  "nd",
  "gumboro",
]);

function migrateValidation(raw: unknown): FindingValidation {
  if (raw === "benar") return "akan-dicek";
  if (raw === "bukan") return "normal";
  if (
    raw === "belum" ||
    raw === "akan-dicek" ||
    raw === "normal" ||
    raw === "dilaporkan"
  ) {
    return raw;
  }
  return "belum";
}

function normalizeBoundingBoxes(rawBoxes: unknown): BoundingBox[] {
  if (!Array.isArray(rawBoxes)) return [];
  const valid: BoundingBox[] = [];
  for (const b of rawBoxes) {
    if (!b || typeof b !== "object") continue;
    const item = b as Partial<BoundingBox>;
    if (
      typeof item.id !== "string" ||
      typeof item.label !== "string" ||
      typeof item.confidence !== "number"
    ) {
      continue;
    }
    const cls = VALID_FECAL_CLASSES.has(item.modelClass as BoundingBox["modelClass"])
      ? (item.modelClass as BoundingBox["modelClass"])
      : item.severity === "Bahaya"
        ? "fecal_blood_spot"
        : item.severity === "Waspada"
          ? "wet_clumped_litter"
          : "fecal_normal";
    valid.push({
      id: item.id,
      label: item.label,
      modelClass: cls,
      confidence: item.confidence,
      xPct: typeof item.xPct === "number" ? item.xPct : 25,
      yPct: typeof item.yPct === "number" ? item.yPct : 30,
      wPct: typeof item.wPct === "number" ? item.wPct : 14,
      hPct: typeof item.hPct === "number" ? item.hPct : 16,
      severity:
        item.severity === "Bahaya" ||
        item.severity === "Waspada" ||
        item.severity === "Aman"
          ? item.severity
          : "Waspada",
    });
  }
  return valid;
}

function hydrateFinding(
  raw: Record<string, unknown>,
  fromLegacyV4 = false
): FindingItem | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.title !== "string") {
    return null;
  }

  // During v4->v5 migration, keep only user-created RGB fecal findings via strict allowlist
  if (fromLegacyV4) {
    const isUserFecalCapture =
      raw.id.startsWith("temuan-fpv-") || raw.id.startsWith("temuan-rgb-");
    const hasFecalKind = VALID_VISUAL_KINDS.has(
      raw.visualKind as FindingItem["visualKind"]
    );
    const hasValidSlug =
      typeof raw.dictionarySlug === "string" &&
      VALID_DICT_SLUGS.has(raw.dictionarySlug);
    if (!isUserFecalCapture || !hasFecalKind || !hasValidSlug) {
      return null;
    }
  }

  const preset = DEFAULT_FINDINGS.find((d) => d.id === raw.id);
  const visualKind: FindingItem["visualKind"] =
    raw.visualKind === "feses-merah" ||
    raw.visualKind === "sekam-lembap" ||
    raw.visualKind === "feses-hijau" ||
    raw.visualKind === "feses-normal"
      ? raw.visualKind
      : preset?.visualKind ?? "feses-merah";

  const zone = typeof raw.zone === "string" ? raw.zone : preset?.zone ?? "B";
  const fallbackClip = getDemoClipForZone(zone);

  const rawMeta = raw.aiMeta as Partial<AiCaptureMeta> | undefined;
  const captureSource: AiCaptureMeta["captureSource"] =
    rawMeta?.captureSource === "video-kandang" ||
    rawMeta?.captureSource === "kamera-perangkat" ||
    rawMeta?.captureSource === "edge-rover"
      ? rawMeta.captureSource
      : "video-kandang";

  const hydratedBoxes = normalizeBoundingBoxes(rawMeta?.boxes);

  const aiMeta: AiCaptureMeta =
    rawMeta && typeof rawMeta.imageSrc === "string"
      ? {
          captureSource,
          modelName:
            typeof rawMeta.modelName === "string"
              ? rawMeta.modelName
              : fallbackClip.modelName,
          frameConsensus:
            typeof rawMeta.frameConsensus === "string"
              ? rawMeta.frameConsensus
              : "4/5 frame konsisten",
          led5000kOn:
            typeof rawMeta.led5000kOn === "boolean" ? rawMeta.led5000kOn : true,
          cameraAngleLabel:
            typeof rawMeta.cameraAngleLabel === "string"
              ? rawMeta.cameraAngleLabel
              : "Kamera RGB 45° Lantai",
          imageSrc: rawMeta.imageSrc,
          imageAlt:
            typeof rawMeta.imageAlt === "string"
              ? rawMeta.imageAlt
              : fallbackClip.imageAlt,
          videoSrc:
            typeof rawMeta.videoSrc === "string"
              ? rawMeta.videoSrc
              : captureSource === "video-kandang"
                ? fallbackClip.videoSrc
                : null,
          videoTimestampSec:
            typeof rawMeta.videoTimestampSec === "number"
              ? rawMeta.videoTimestampSec
              : captureSource === "video-kandang"
                ? (fallbackClip.spots[0]?.timeSec ?? 3)
                : null,
          videoAttribution:
            typeof rawMeta.videoAttribution === "string"
              ? rawMeta.videoAttribution
              : captureSource === "video-kandang"
                ? fallbackClip.videoAttribution
                : null,
          boxes: hydratedBoxes.length > 0 ? hydratedBoxes : fallbackClip.boxes,
        }
      : preset?.aiMeta ?? {
          captureSource: "video-kandang",
          modelName: fallbackClip.modelName,
          frameConsensus: "4/5 frame konsisten",
          led5000kOn: true,
          cameraAngleLabel: "Kamera RGB 45° Lantai",
          imageSrc: fallbackClip.imageSrc,
          imageAlt: fallbackClip.imageAlt,
          videoSrc: fallbackClip.videoSrc,
          videoTimestampSec: fallbackClip.spots[0]?.timeSec ?? 3,
          videoAttribution: fallbackClip.videoAttribution,
          boxes: fallbackClip.boxes,
        };

  return {
    id: raw.id,
    barnId:
      typeof raw.barnId === "string" ? raw.barnId : preset?.barnId ?? "kandang-a",
    zone,
    distanceLabel:
      typeof raw.distanceLabel === "string"
        ? raw.distanceLabel
        : preset?.distanceLabel ?? "jalur inspeksi RGB",
    time: typeof raw.time === "string" ? raw.time : preset?.time ?? "07.30",
    title: raw.title,
    shortMeta:
      typeof raw.shortMeta === "string"
        ? raw.shortMeta
        : preset?.shortMeta ?? "temuan feses RGB",
    evidenceSummary:
      typeof raw.evidenceSummary === "string"
        ? raw.evidenceSummary
        : preset?.evidenceSummary ?? fallbackClip.subtitle,
    status:
      raw.status === "Bahaya" ||
      raw.status === "Waspada" ||
      raw.status === "Aman"
        ? raw.status
        : preset?.status ?? "Waspada",
    bucket:
      raw.bucket === "perlu-dicek" ||
      raw.bucket === "dicatat" ||
      raw.bucket === "selesai"
        ? raw.bucket
        : preset?.bucket ?? "perlu-dicek",
    validation: migrateValidation(raw.validation),
    photoCount: typeof raw.photoCount === "number" ? raw.photoCount : 3,
    visualKind,
    tempC: typeof raw.tempC === "number" ? raw.tempC : fallbackClip.tempC,
    humidityPct:
      typeof raw.humidityPct === "number"
        ? raw.humidityPct
        : fallbackClip.humidityPct,
    steps:
      Array.isArray(raw.steps) && raw.steps.length > 0
        ? raw.steps.filter((s): s is string => typeof s === "string")
        : preset?.steps ?? fallbackClip.steps,
    dictionarySlug:
      typeof raw.dictionarySlug === "string" &&
      VALID_DICT_SLUGS.has(raw.dictionarySlug)
        ? raw.dictionarySlug
        : preset?.dictionarySlug ?? fallbackClip.dictionarySlug,
    dictionaryLabel:
      typeof raw.dictionaryLabel === "string"
        ? raw.dictionaryLabel
        : preset?.dictionaryLabel ?? fallbackClip.dictionaryLabel,
    aiMeta,
  };
}

const BroverContext = createContext<BroverContextValue | null>(null);

export function BroverStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<BroverState>({
    hydrated: false,
    theme: "light",
    user: {
      name: "Pak Hendra",
      email: "hendra.farm@brover.id",
      authMethod: "google",
    },
    barns: [DEFAULT_BARN, SECOND_BARN],
    activeBarnId: DEFAULT_BARN.id,
    draftBarn: INITIAL_DRAFT,
    offlineSimulated: false,
    sensors: DEFAULT_SENSORS,
    findings: DEFAULT_FINDINGS,
    vetContact: null,
    notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
    activeLearningCount: 3,
    offlineQueueCount: 0,
    edgeEndpointUrl: DEFAULT_EDGE_URL,
  });

  useEffect(() => {
    try {
      const rawV5 = window.localStorage.getItem(STORAGE_KEY);
      const rawV4 = rawV5
        ? null
        : window.localStorage.getItem(LEGACY_STORAGE_KEY);
      const raw = rawV5 ?? rawV4;
      const isMigratingFromV4 = !rawV5 && Boolean(rawV4);

      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BroverState>;
        const rawFindings = Array.isArray(parsed.findings)
          ? (parsed.findings as unknown as Record<string, unknown>[])
          : [];

        const hydratedFindings = rawFindings
          .map((item) => hydrateFinding(item, isMigratingFromV4))
          .filter((item): item is FindingItem => item !== null);

        const nextFindings = isMigratingFromV4
          ? [...hydratedFindings, ...DEFAULT_FINDINGS]
          : hydratedFindings.length > 0
            ? hydratedFindings
            : DEFAULT_FINDINGS;

        setState((prev) => ({
          ...prev,
          barns:
            Array.isArray(parsed.barns) && parsed.barns.length > 0
              ? parsed.barns
              : prev.barns,
          activeBarnId:
            typeof parsed.activeBarnId === "string"
              ? parsed.activeBarnId
              : prev.activeBarnId,
          user: parsed.user !== undefined ? parsed.user : prev.user,
          draftBarn: parsed.draftBarn ?? prev.draftBarn,
          offlineSimulated: Boolean(parsed.offlineSimulated),
          sensors: {
            ...DEFAULT_SENSORS,
            ...(parsed.sensors ?? {}),
          },
          theme: parsed.theme === "dark" ? "dark" : "light",
          findings: nextFindings,
          vetContact: parsed.vetContact ?? null,
          notificationPrefs:
            parsed.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS,
          activeLearningCount:
            typeof parsed.activeLearningCount === "number"
              ? parsed.activeLearningCount
              : prev.activeLearningCount,
          offlineQueueCount:
            typeof parsed.offlineQueueCount === "number"
              ? parsed.offlineQueueCount
              : prev.offlineQueueCount,
          edgeEndpointUrl:
            typeof parsed.edgeEndpointUrl === "string"
              ? normalizeValidHttpUrl(parsed.edgeEndpointUrl) ?? DEFAULT_EDGE_URL
              : DEFAULT_EDGE_URL,
          hydrated: true,
        }));
      } else {
        // Fresh client session: shift demo barn entry dates relative to today cleanly post-hydration
        const relA = getRelativeDocDate(18);
        const relB = getRelativeDocDate(11);
        const relDraft = getRelativeDocDate(14);
        setState((prev) => ({
          ...prev,
          barns: prev.barns.map((b) =>
            b.id === DEFAULT_BARN.id
              ? { ...b, docEntryDate: relA }
              : b.id === SECOND_BARN.id
                ? { ...b, docEntryDate: relB }
                : b
          ),
          draftBarn: { ...prev.draftBarn, docEntryDate: relDraft },
          hydrated: true,
        }));
      }
    } catch {
      setState((prev) => ({ ...prev, hydrated: true }));
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = state.theme;
    }
  }, [state.theme]);

  useEffect(() => {
    if (!state.hydrated) return;
    const { hydrated: _h, ...serializable } = state;
    void _h;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
      try {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // Ignore cleanup failure
      }
    } catch {
      // Evict legacy v4 payload first to free quota before saving lightweight fallback
      try {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // Ignore cleanup failure
      }
      // QuotaExceededError fallback: trim large base64 data:image snapshots so core state always persists
      const lightweight = {
        ...serializable,
        findings: serializable.findings.map((f) => ({
          ...f,
          aiMeta: {
            ...f.aiMeta,
            imageSrc: f.aiMeta.imageSrc.startsWith("data:")
              ? "/captures/feses-normal-sekam.png"
              : f.aiMeta.imageSrc,
          },
        })),
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweight));
      } catch {
        // Storage disabled in private mode
      }
    }
  }, [state]);

  const login = (user: UserProfile) => {
    setState((prev) => ({ ...prev, user }));
  };

  const logout = () => {
    setState((prev) => ({ ...prev, user: null }));
  };

  const updateDraftBarn = (patch: Partial<DraftBarnInput>) => {
    setState((prev) => ({
      ...prev,
      draftBarn: { ...prev.draftBarn, ...patch },
    }));
  };

  const finalizeSetupBarn = (
    device?: { id: string; battery: number } | null
  ): BarnProfile => {
    const day = getCycleDayFromDoc(state.draftBarn.docEntryDate);
    const std = getStrainStandardByAge(day, state.draftBarn.strain);
    const newBarn: BarnProfile = {
      ...state.draftBarn,
      id: `kandang-${Date.now()}`,
      name: state.draftBarn.name.trim() || "Kandang Baru",
      location: state.draftBarn.location.trim() || "Bogor",
      deviceId: device ? device.id : null,
      deviceBattery: device ? device.battery : null,
      lastSyncedAt: null,
      sampledPoints: 0,
      hasSyncedData: false,
      sanitation: {
        brushedLitter: false,
        sprayedDisinfectant: false,
        driedBeforeDock: false,
        completedAt: null,
      },
      abkNote: {
        depletionBirds: 0,
        sampledWeightG: std.targetWeightG,
        feedKgToday: 250,
        fcrEstimate: 1.3,
      },
    };
    setState((prev) => ({
      ...prev,
      barns: [...prev.barns, newBarn],
      activeBarnId: newBarn.id,
      draftBarn: INITIAL_DRAFT,
    }));
    return newBarn;
  };

  const connectDeviceToActiveBarn = (device: {
    id: string;
    battery: number;
  }) => {
    setState((prev) => ({
      ...prev,
      barns: prev.barns.map((b) =>
        b.id === prev.activeBarnId
          ? {
              ...b,
              deviceId: device.id,
              deviceBattery: device.battery,
            }
          : b
      ),
    }));
  };

  const completeRoverSync = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setState((prev) => ({
      ...prev,
      offlineQueueCount: 0,
      barns: prev.barns.map((b) =>
        b.id === prev.activeBarnId
          ? {
              ...b,
              deviceId: b.deviceId ?? "BROVER-7F2A",
              deviceBattery: b.deviceBattery ?? 81,
              lastSyncedAt: `${hh}.${mm}`,
              sampledPoints: 12,
              hasSyncedData: true,
              sanitation: {
                brushedLitter: false,
                sprayedDisinfectant: false,
                driedBeforeDock: false,
                completedAt: null,
              },
            }
          : b
      ),
    }));
  };

  const toggleEmptyDemoState = () => {
    setState((prev) => ({
      ...prev,
      barns: prev.barns.map((b) =>
        b.id === prev.activeBarnId
          ? { ...b, hasSyncedData: !b.hasSyncedData }
          : b
      ),
    }));
  };

  const toggleSanitationStep = (
    step: "brushedLitter" | "sprayedDisinfectant" | "driedBeforeDock"
  ) => {
    setState((prev) => ({
      ...prev,
      barns: prev.barns.map((b) => {
        if (b.id !== prev.activeBarnId) return b;
        const nextSan = {
          ...b.sanitation,
          [step]: !b.sanitation[step],
        };
        const allDone =
          nextSan.brushedLitter &&
          nextSan.sprayedDisinfectant &&
          nextSan.driedBeforeDock;
        const now = new Date();
        nextSan.completedAt = allDone
          ? `${String(now.getHours()).padStart(2, "0")}.${String(
              now.getMinutes()
            ).padStart(2, "0")}`
          : null;
        return { ...b, sanitation: nextSan };
      }),
    }));
  };

  const updateAbkNote = (patch: Partial<DailyAbkNote>) => {
    setState((prev) => ({
      ...prev,
      barns: prev.barns.map((b) =>
        b.id === prev.activeBarnId
          ? { ...b, abkNote: { ...b.abkNote, ...patch } }
          : b
      ),
    }));
  };

  const setActiveBarnId = (id: string) => {
    setState((prev) => ({ ...prev, activeBarnId: id }));
  };

  const setOfflineSimulated = (offline: boolean) => {
    setState((prev) => ({
      ...prev,
      offlineSimulated: offline,
      offlineQueueCount: offline ? prev.offlineQueueCount : 0,
    }));
  };

  const updateFinding = (
    id: string,
    patch: Partial<Pick<FindingItem, "bucket" | "validation">>
  ) => {
    setState((prev) => {
      let incrementActiveLearning = false;
      const nextFindings = prev.findings.map((f) => {
        if (f.id !== id) return f;
        const nextValidation = patch.validation ?? f.validation;
        if (patch.validation === "normal" && f.validation !== "normal") {
          incrementActiveLearning = true;
        }
        const syncedBucket: FindingBucket =
          patch.bucket ??
          (patch.validation === "normal" ? "selesai" : f.bucket);

        return {
          ...f,
          ...patch,
          validation: nextValidation,
          bucket: syncedBucket,
        };
      });

      return {
        ...prev,
        findings: nextFindings,
        activeLearningCount: incrementActiveLearning
          ? prev.activeLearningCount + 1
          : prev.activeLearningCount,
      };
    });
  };

  const addFinding = (finding: FindingItem) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const syncedTime = `${hh}.${mm}`;

    setState((prev) => ({
      ...prev,
      findings: [finding, ...prev.findings],
      barns: prev.barns.map((b) =>
        b.id === finding.barnId
          ? {
              ...b,
              hasSyncedData: true,
              lastSyncedAt: syncedTime,
              sampledPoints: Math.max(1, b.sampledPoints),
            }
          : b
      ),
      offlineQueueCount: prev.offlineSimulated
        ? prev.offlineQueueCount + 1
        : prev.offlineQueueCount,
    }));
  };

  const setEdgeEndpointUrl = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) {
      setState((prev) => ({ ...prev, edgeEndpointUrl: DEFAULT_EDGE_URL }));
      return;
    }
    const valid = normalizeValidHttpUrl(trimmed);
    if (!valid) return;
    setState((prev) => ({
      ...prev,
      edgeEndpointUrl: valid,
    }));
  };

  const saveVetContact = (contact: VetContact) => {
    setState((prev) => ({ ...prev, vetContact: contact }));
  };

  const updateBarn = (
    id: string,
    patch: Partial<
      Pick<
        BarnProfile,
        "name" | "location" | "birdCount" | "docEntryDate" | "strain" | "houseType"
      >
    >
  ) => {
    setState((prev) => ({
      ...prev,
      barns: prev.barns.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const deleteBarn = (id: string) => {
    setState((prev) => {
      if (prev.barns.length <= 1) return prev;
      const nextBarns = prev.barns.filter((b) => b.id !== id);
      const nextActive =
        prev.activeBarnId === id ? nextBarns[0].id : prev.activeBarnId;
      return {
        ...prev,
        barns: nextBarns,
        activeBarnId: nextActive,
      };
    });
  };

  const updateNotificationPrefs = (patch: Partial<NotificationPrefs>) => {
    setState((prev) => ({
      ...prev,
      notificationPrefs: { ...prev.notificationPrefs, ...patch },
    }));
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  };

  const toggleSensor = (key: SensorKey) => {
    setState((prev) => ({
      ...prev,
      sensors: {
        ...prev.sensors,
        [key]: !prev.sensors[key],
      },
    }));
  };

  const setAllSensors = (enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      sensors: {
        fecalCamera: enabled,
        tempHumidity: enabled,
        ammoniaGas: enabled,
        floodLed: enabled,
      },
    }));
  };

  return (
    <BroverContext.Provider
      value={{
        ...state,
        toggleTheme,
        toggleSensor,
        setAllSensors,
        login,
        logout,
        updateDraftBarn,
        finalizeSetupBarn,
        connectDeviceToActiveBarn,
        completeRoverSync,
        toggleEmptyDemoState,
        toggleSanitationStep,
        updateAbkNote,
        setActiveBarnId,
        setOfflineSimulated,
        updateFinding,
        addFinding,
        setEdgeEndpointUrl,
        saveVetContact,
        updateBarn,
        deleteBarn,
        updateNotificationPrefs,
      }}
    >
      {children}
    </BroverContext.Provider>
  );
}

export function useBroverStore() {
  const ctx = useContext(BroverContext);
  if (!ctx) {
    throw new Error("useBroverStore must be used inside BroverStoreProvider");
  }
  return ctx;
}

export function getCycleDayFromDoc(docEntryDate: string): number {
  if (!docEntryDate) return 1;
  const start = new Date(docEntryDate).getTime();
  if (Number.isNaN(start)) return 1;
  const diffDays = Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

export function generateZoneLabels(rows: number, cols: number): string[][] {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const grid: string[][] = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    const row: string[] = [];
    for (let c = 0; c < cols; c++) {
      row.push(alphabet[idx] ?? `Z${idx + 1}`);
      idx++;
    }
    grid.push(row);
  }
  return grid;
}

type RawZonePreset = Omit<ZoneTelemetry, "code" | "thermalFit" | "thi">;

const PRESET_ZONE_DATA_KANDANG_A: Record<string, RawZonePreset> = {
  A: {
    laneLabel: "Jalur 1 · dekat pintu barat",
    status: "Aman",
    tempC: 27.1,
    humidityPct: 64,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Sekam kering merata, feses padat normal, serta suhu dan kelembapan sesuai standar umur.",
    checkedAt: "07.31",
  },
  B: {
    laneLabel: "Jalur 2 · sekitar 12 m dari pintu",
    status: "Bahaya",
    tempC: 31.8,
    humidityPct: 86,
    ammoniaTrend: "Lonjakan tinggi",
    fecalStatus: "Kandidat Berdarah",
    fecalCandidates: 3,
    demoVideoSrc: "/videos/pio-zona-b.mp4",
    note: "Terdeteksi 3 titik kandidat feses abnormal (2 kemerahan dan 1 kehijauan) pada pantauan kamera RGB 45°.",
    checkedAt: "07.38",
  },
  C: {
    laneLabel: "Jalur 3 · sisi tirai tengah",
    status: "Waspada",
    tempC: 29.6,
    humidityPct: 79,
    ammoniaTrend: "Cenderung naik",
    fecalStatus: "Feses Encer / Lembap",
    fecalCandidates: 1,
    demoVideoSrc: "/videos/pio-zona-f.mp4",
    note: "1 kandidat feses encer ringan di sisi tirai tengah saat suhu mulai di atas rentang standar umur.",
    checkedAt: "07.40",
  },
  D: {
    laneLabel: "Jalur 4 · ujung timur",
    status: "Aman",
    tempC: 27.4,
    humidityPct: 66,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Sekam kering dan feses padat normal, aliran ventilasi ujung timur lancar.",
    checkedAt: "07.42",
  },
  E: {
    laneLabel: "Jalur 1 balik · dekat pintu",
    status: "Aman",
    tempC: 26.9,
    humidityPct: 63,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Permukaan sekam kering merata tanpa kandidat feses abnormal.",
    checkedAt: "07.33",
  },
  F: {
    laneLabel: "Jalur 2 balik · bawah nipple",
    status: "Waspada",
    tempC: 29.2,
    humidityPct: 82,
    ammoniaTrend: "Cenderung naik",
    fecalStatus: "Feses Encer / Lembap",
    fecalCandidates: 2,
    demoVideoSrc: "/videos/pio-zona-f.mp4",
    note: "Sekam menggumpal lembap di bawah jalur nipple drinker disertai 2 titik kandidat feses cair.",
    checkedAt: "07.36",
  },
  G: {
    laneLabel: "Jalur 3 balik · tengah",
    status: "Aman",
    tempC: 27.3,
    humidityPct: 65,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Lantai sekam kering stabil, tidak ditemukan kandidat feses abnormal.",
    checkedAt: "07.39",
  },
  H: {
    laneLabel: "Jalur 4 balik · dekat exhaust",
    status: "Aman",
    tempC: 27.6,
    humidityPct: 67,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Feses padat normal dan suhu sesuai target pemeliharaan.",
    checkedAt: "07.41",
  },
};

/**
 * Distinct telemetry profile for Kandang B (Lembah) - Day 11 Ross 308 Open House
 * Mostly Aman within brooding target (28.0-30.0 °C) with 1 Waspada zone at C.
 */
const PRESET_ZONE_DATA_KANDANG_B: Record<string, RawZonePreset> = {
  A: {
    laneLabel: "Jalur 1 · area brooding barat",
    status: "Aman",
    tempC: 28.6,
    humidityPct: 61,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Suhu brooding Ross 308 ideal, sekam kering dan feses padat normal.",
    checkedAt: "06.48",
  },
  B: {
    laneLabel: "Jalur 2 · tengah kandang",
    status: "Aman",
    tempC: 29.1,
    humidityPct: 62,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Sekam kering gembur, tidak ada kandidat feses abnormal.",
    checkedAt: "06.50",
  },
  C: {
    laneLabel: "Jalur 3 · sisi timur dekat minum",
    status: "Waspada",
    tempC: 30.6,
    humidityPct: 74,
    ammoniaTrend: "Cenderung naik",
    fecalStatus: "Feses Encer / Lembap",
    fecalCandidates: 1,
    demoVideoSrc: "/videos/pio-zona-f.mp4",
    note: "Sekam agak lembap disertai 1 kandidat feses encer lokal di dekat tempat minum.",
    checkedAt: "06.51",
  },
  D: {
    laneLabel: "Jalur 1 balik · sisi selatan",
    status: "Aman",
    tempC: 28.4,
    humidityPct: 60,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Ventilasi alami sejuk, lantai sekam kering dan feses normal.",
    checkedAt: "06.52",
  },
  E: {
    laneLabel: "Jalur 2 balik · tengah lembah",
    status: "Aman",
    tempC: 28.9,
    humidityPct: 63,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Kondisi sekam stabil kering tanpa bercak feses abnormal.",
    checkedAt: "06.54",
  },
  F: {
    laneLabel: "Jalur 3 balik · dekat pintu keluar",
    status: "Aman",
    tempC: 29.2,
    humidityPct: 64,
    ammoniaTrend: "Stabil",
    fecalStatus: "Feses Normal",
    fecalCandidates: 0,
    demoVideoSrc: "/videos/kandang-zona-a.mp4",
    note: "Suhu, kelembapan, dan kondisi feses stabil sesuai standar brooding akhir.",
    checkedAt: "06.55",
  },
};

export function getBarnZoneTelemetry(barn: BarnProfile): ZoneTelemetry[][] {
  const day = getCycleDayFromDoc(barn.docEntryDate);
  const target = getStrainStandardByAge(day, barn.strain);
  const labels = generateZoneLabels(barn.rows, barn.cols);
  const isKandangB = barn.id === "kandang-b";
  const presetMap = isKandangB
    ? PRESET_ZONE_DATA_KANDANG_B
    : barn.id === "kandang-a"
      ? PRESET_ZONE_DATA_KANDANG_A
      : null;

  return labels.map((row, rowIdx) =>
    row.map((code, colIdx) => {
      const preset = presetMap?.[code];
      if (preset) {
        return {
          code,
          ...preset,
          thi: computeThi(preset.tempC, preset.humidityPct),
          thermalFit: evaluateThermalFit(preset.tempC, target),
        };
      }
      const midTemp = (target.minTempC + target.maxTempC) / 2;
      const offset = (((rowIdx * 3 + colIdx) % 3) - 1) * 0.3;
      const fallbackTemp = Number((midTemp + offset).toFixed(1));
      const fallbackRh = Math.round((target.minRhPct + target.maxRhPct) / 2);
      return {
        code,
        laneLabel: `Petak zona ${code}`,
        status: "Aman",
        thermalFit: evaluateThermalFit(fallbackTemp, target),
        tempC: fallbackTemp,
        humidityPct: fallbackRh,
        thi: computeThi(fallbackTemp, fallbackRh),
        ammoniaTrend: "Stabil",
        fecalStatus: "Feses Normal",
        fecalCandidates: 0,
        demoVideoSrc: "/videos/kandang-zona-a.mp4",
        note: "Sekam kering dan feses normal sesuai standar umur pemeliharaan.",
        checkedAt: barn.lastSyncedAt ?? "07.42",
      };
    })
  );
}
