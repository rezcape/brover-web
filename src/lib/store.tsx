"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { RiskStatus } from "@/components/ui/primitives";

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
 * (Peer-reviewed & official strain handbooks — NO arbitrary 0-100 health score).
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
  audioClass:
    | "Pernapasan Normal"
    | "Indikasi Ngorok (CRD/IB/ND)"
    | "Suara Bising Kandang";
  snoreSegments: string; // e.g. "2/3 segmen × 5 dtk"
  fecalCandidates: number;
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
export type FindingValidation = "belum" | "benar" | "bukan";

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
  visualKind: "feses-merah" | "ayam-lesu" | "sekam-lembap";
  tempC: number;
  humidityPct: number;
  audioLabel: string;
  hasSnoreAudio: boolean;
  steps: string[];
  dictionarySlug: string;
  dictionaryLabel: string;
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
  findings: FindingItem[];
  vetContact: VetContact | null;
  notificationPrefs: NotificationPrefs;
};

type BroverContextValue = BroverState & {
  toggleTheme: () => void;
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
  saveVetContact: (contact: VetContact) => void;
  updateBarn: (
    id: string,
    patch: Partial<
      Pick<BarnProfile, "name" | "location" | "birdCount" | "docEntryDate">
    >
  ) => void;
  deleteBarn: (id: string) => void;
  updateNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
};

const STORAGE_KEY = "brover_asprak_pwa_v3";

function getDefaultDocDate(daysAgo = 18): string {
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
  docEntryDate: getDefaultDocDate(18),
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
  docEntryDate: getDefaultDocDate(11),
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
  docEntryDate: getDefaultDocDate(14),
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
    title: "Kotoran berdarah",
    shortMeta: "3 titik berdekatan",
    evidenceSummary:
      "Terlihat 3 titik kotoran kemerahan berdekatan di lantai sekam jalur tengah.",
    status: "Bahaya",
    bucket: "perlu-dicek",
    validation: "belum",
    photoCount: 3,
    visualKind: "feses-merah",
    tempC: 31.8,
    humidityPct: 86,
    audioLabel: "Rekaman Zona B · tidak ada ngorok di titik ini",
    hasSnoreAudio: false,
    steps: [
      "Cek ayam yang tampak lesu atau pucat di sekitar 2–3 meter",
      "Perhatikan apakah ada kotoran kemerahan lain di dekatnya",
      "Pisahkan ayam yang lemas ke petak terpisah",
    ],
    dictionarySlug: "koksidiosis",
    dictionaryLabel: "Koksidiosis (Berak Darah)",
  },
  {
    id: "temuan-b2",
    barnId: "kandang-a",
    zone: "B",
    distanceLabel: "jalur tengah dekat tempat minum",
    time: "07.38",
    title: "Ayam menyendiri & suara ngorok",
    shortMeta: " postur menunduk + suara ngorok",
    evidenceSummary:
      "Satu ekor tampak duduk menyendiri dengan paruh sedikit terbuka, disertai suara ngorok berulang.",
    status: "Bahaya",
    bucket: "perlu-dicek",
    validation: "belum",
    photoCount: 2,
    visualKind: "ayam-lesu",
    tempC: 31.8,
    humidityPct: 86,
    audioLabel: "Rekaman Zona B · terdengar ngorok",
    hasSnoreAudio: true,
    steps: [
      "Dengarkan langsung napas ayam yang duduk menyendiri di Zona B",
      "Pastikan tirai atau aliran udara di jalur tengah tidak pengap",
      "Pisahkan ayam yang ngorok ke petak terpisah agar mudah dipantau",
    ],
    dictionarySlug: "crd",
    dictionaryLabel: "Ngorok / Gangguan Napas (CRD)",
  },
  {
    id: "temuan-f1",
    barnId: "kandang-a",
    zone: "F",
    distanceLabel: "bawah jalur minum",
    time: "07.36",
    title: "Sekam lembap & kotoran agak cair",
    shortMeta: "bawah jalur minum",
    evidenceSummary:
      "Sekam di bawah tempat minum tampak basah dan menggumpal sekitar 1 meter.",
    status: "Waspada",
    bucket: "dicatat",
    validation: "belum",
    photoCount: 2,
    visualKind: "sekam-lembap",
    tempC: 29.2,
    humidityPct: 82,
    audioLabel: "Rekaman Zona F · suara kipas & minum normal",
    hasSnoreAudio: false,
    steps: [
      "Periksa apakah ada tetesan air minum yang bocor di Zona F",
      "Taburkan sekam kering baru di bagian yang basah",
      "Aduk ringan permukaan sekam supaya tidak memicu bau amonia",
    ],
    dictionarySlug: "kolibasilosis",
    dictionaryLabel: "Diare & Sekam Lembap",
  },
  {
    id: "temuan-c1",
    barnId: "kandang-a",
    zone: "C",
    distanceLabel: "sisi tirai tengah",
    time: "07.40",
    title: "Napas cepat karena agak panas",
    shortMeta: "ayam berkumpul di tepi",
    evidenceSummary:
      "Beberapa ayam tampak membuka paruh karena udara sisi tengah mulai hangat.",
    status: "Waspada",
    bucket: "dicatat",
    validation: "belum",
    photoCount: 1,
    visualKind: "ayam-lesu",
    tempC: 29.6,
    humidityPct: 79,
    audioLabel: "Rekaman Zona C · napas agak cepat",
    hasSnoreAudio: false,
    steps: [
      "Buka sedikit tirai samping atau tambah aliran angin di Zona C",
      "Pastikan air minum sejuk tersedia penuh sebelum siang",
      "Cek kembali 30 menit setelah udara mengalir",
    ],
    dictionarySlug: "crd",
    dictionaryLabel: "Cek Pernapasan & Suhu",
  },
];

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  bahayaPush: true,
  cuacaPagi: true,
  waspadaInAppOnly: true,
};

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
    findings: DEFAULT_FINDINGS,
    vetContact: null,
    notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BroverState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          theme: parsed.theme === "dark" ? "dark" : "light",
          findings:
            parsed.findings && parsed.findings.length > 0
              ? parsed.findings
              : DEFAULT_FINDINGS,
          vetContact: parsed.vetContact ?? null,
          notificationPrefs:
            parsed.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS,
          hydrated: true,
        }));
      } else {
        setState((prev) => ({ ...prev, hydrated: true }));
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
    try {
      const { hydrated: _h, ...serializable } = state;
      void _h;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota errors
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
    setState((prev) => ({ ...prev, offlineSimulated: offline }));
  };

  const updateFinding = (
    id: string,
    patch: Partial<Pick<FindingItem, "bucket" | "validation">>
  ) => {
    setState((prev) => ({
      ...prev,
      findings: prev.findings.map((f) =>
        f.id === id ? { ...f, ...patch } : f
      ),
    }));
  };

  const saveVetContact = (contact: VetContact) => {
    setState((prev) => ({ ...prev, vetContact: contact }));
  };

  const updateBarn = (
    id: string,
    patch: Partial<
      Pick<BarnProfile, "name" | "location" | "birdCount" | "docEntryDate">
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

  return (
    <BroverContext.Provider
      value={{
        ...state,
        toggleTheme,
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

type RawZonePreset = Omit<ZoneTelemetry, "code" | "thermalFit">;

const PRESET_ZONE_DATA: Record<string, RawZonePreset> = {
  A: {
    laneLabel: "Jalur 1 · dekat pintu barat",
    status: "Aman",
    tempC: 27.1,
    humidityPct: 64,
    thi: 75,
    ammoniaTrend: "Stabil",
    audioClass: "Pernapasan Normal",
    snoreSegments: "0/3 segmen × 5 dtk",
    fecalCandidates: 0,
    note: "Suhu & kelembapan sesuai standar umur, sebaran ayam merata.",
    checkedAt: "07.31",
  },
  B: {
    laneLabel: "Jalur 2 · ±12 m dari pintu",
    status: "Bahaya",
    tempC: 31.8,
    humidityPct: 86,
    thi: 84,
    ammoniaTrend: "Lonjakan tinggi",
    audioClass: "Indikasi Ngorok (CRD/IB/ND)",
    snoreSegments: "3/3 segmen × 5 dtk",
    fecalCandidates: 3,
    note: "Kandidat feses berdarah (3 titik) & indikasi ngorok konsisten di rekaman 15 detik.",
    checkedAt: "07.38",
  },
  C: {
    laneLabel: "Jalur 3 · sisi tirai tengah",
    status: "Waspada",
    tempC: 29.6,
    humidityPct: 79,
    thi: 80,
    ammoniaTrend: "Cenderung naik",
    audioClass: "Indikasi Ngorok (CRD/IB/ND)",
    snoreSegments: "1/3 segmen × 5 dtk",
    fecalCandidates: 0,
    note: "Di atas rentang suhu standar umur & kelembapan sekam meningkat.",
    checkedAt: "07.40",
  },
  D: {
    laneLabel: "Jalur 4 · ujung timur",
    status: "Aman",
    tempC: 27.4,
    humidityPct: 66,
    thi: 76,
    ammoniaTrend: "Stabil",
    audioClass: "Pernapasan Normal",
    snoreSegments: "0/3 segmen × 5 dtk",
    fecalCandidates: 0,
    note: "Aliran ventilasi lancar, postur ayam aktif.",
    checkedAt: "07.42",
  },
  E: {
    laneLabel: "Jalur 1 balik · dekat pintu",
    status: "Aman",
    tempC: 26.9,
    humidityPct: 63,
    thi: 75,
    ammoniaTrend: "Stabil",
    audioClass: "Pernapasan Normal",
    snoreSegments: "0/3 segmen × 5 dtk",
    fecalCandidates: 0,
    note: "Aktivitas makan dan minum normal.",
    checkedAt: "07.33",
  },
  F: {
    laneLabel: "Jalur 2 balik · bawah nipple",
    status: "Waspada",
    tempC: 29.2,
    humidityPct: 82,
    thi: 80,
    ammoniaTrend: "Cenderung naik",
    audioClass: "Suara Bising Kandang",
    snoreSegments: "Bising kipas (0 ngorok)",
    fecalCandidates: 1,
    note: "Sekam lembap di bawah jalur nipple drinker & 1 kandidat feses cair.",
    checkedAt: "07.36",
  },
  G: {
    laneLabel: "Jalur 3 balik · tengah",
    status: "Aman",
    tempC: 27.3,
    humidityPct: 65,
    thi: 76,
    ammoniaTrend: "Stabil",
    audioClass: "Pernapasan Normal",
    snoreSegments: "0/3 segmen × 5 dtk",
    fecalCandidates: 0,
    note: "Tidak ditemukan gejala fisik maupun feses abnormal.",
    checkedAt: "07.39",
  },
  H: {
    laneLabel: "Jalur 4 balik · dekat exhaust",
    status: "Aman",
    tempC: 27.6,
    humidityPct: 67,
    thi: 77,
    ammoniaTrend: "Stabil",
    audioClass: "Pernapasan Normal",
    snoreSegments: "0/3 segmen × 5 dtk",
    fecalCandidates: 0,
    note: "Suhu sesuai target pemeliharaan.",
    checkedAt: "07.41",
  },
};

export function getBarnZoneTelemetry(barn: BarnProfile): ZoneTelemetry[][] {
  const day = getCycleDayFromDoc(barn.docEntryDate);
  const target = getStrainStandardByAge(day, barn.strain);
  const labels = generateZoneLabels(barn.rows, barn.cols);

  return labels.map((row) =>
    row.map((code) => {
      const preset = PRESET_ZONE_DATA[code];
      if (preset) {
        return {
          code,
          ...preset,
          thermalFit: evaluateThermalFit(preset.tempC, target),
        };
      }
      const fallbackTemp = Number(
        ((target.minTempC + target.maxTempC) / 2).toFixed(1)
      );
      return {
        code,
        laneLabel: `Petak zona ${code}`,
        status: "Aman",
        thermalFit: evaluateThermalFit(fallbackTemp, target),
        tempC: fallbackTemp,
        humidityPct: 65,
        thi: 76,
        ammoniaTrend: "Stabil",
        audioClass: "Pernapasan Normal",
        snoreSegments: "0/3 segmen × 5 dtk",
        fecalCandidates: 0,
        note: "Sesuai standar umur pemeliharaan.",
        checkedAt: barn.lastSyncedAt ?? "07.42",
      };
    })
  );
}
