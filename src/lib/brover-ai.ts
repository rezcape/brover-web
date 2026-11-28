import type {
  AgeStandardTarget,
  BarnProfile,
  BroilerStrain,
  FindingItem,
  ThermalFit,
  ZoneTelemetry,
} from "./store";

export type CaptureSourceMode =
  | "video-kandang"
  | "kamera-perangkat"
  | "edge-rover";

export type BoundingBox = {
  id: string;
  label: string;
  modelClass:
    | "fecal_blood_spot"
    | "fecal_watery_candidate"
    | "fecal_green_candidate"
    | "wet_clumped_litter"
    | "fecal_normal";
  confidence: number;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  severity: "Bahaya" | "Waspada" | "Aman";
};

export type FecalSpotDetection = {
  id: string;
  spotNumber: number;
  timeSec: number;
  timeLabel: string;
  label: string;
  modelClass: BoundingBox["modelClass"];
  confidence: number;
  sizePx: number;
  severity: "Bahaya" | "Waspada" | "Aman";
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  cropImageSrc: string;
  cropImageAlt: string;
  reason: string;
  dictionarySlug: string;
};

export type AiCaptureMeta = {
  captureSource: CaptureSourceMode;
  modelName: string;
  frameConsensus: string;
  led5000kOn: boolean;
  cameraAngleLabel: string;
  imageSrc: string;
  imageAlt: string;
  videoSrc?: string | null;
  videoTimestampSec?: number | null;
  videoAttribution?: string | null;
  boxes: BoundingBox[];
};

export type FecalVideoDemoClip = {
  id: string;
  zone: string;
  title: string;
  subtitle: string;
  videoSrc: string;
  durationSec: number;
  posterSrc: string;
  videoAttribution: string;
  imageSrc: string;
  imageAlt: string;
  modelName: string;
  status: "Bahaya" | "Waspada" | "Aman";
  spots: FecalSpotDetection[];
  boxes: BoundingBox[];
  tempC: number;
  humidityPct: number;
  ammoniaTrend: "Stabil" | "Cenderung naik" | "Lonjakan tinggi";
  obstacleCm: number;
  dictionarySlug: string;
  dictionaryLabel: string;
  steps: string[];
};

const PIO_ATTRIBUTION = "PIO Broiler Dataset · Zenodo 16686320 · CC BY 4.0";
const WIKIMEDIA_ATTRIBUTION =
  "Wikimedia Commons Granja.webm · CC BY-SA 4.0";

function spotsToBoxes(spots: FecalSpotDetection[]): BoundingBox[] {
  return spots.map((s) => ({
    id: s.id,
    label: s.label,
    modelClass: s.modelClass,
    confidence: s.confidence,
    xPct: s.xPct,
    yPct: s.yPct,
    wPct: s.wPct,
    hPct: s.hPct,
    severity: s.severity,
  }));
}

const ZONA_B_SPOTS: FecalSpotDetection[] = [
  {
    id: "spot-b-1",
    spotNumber: 1,
    timeSec: 3,
    timeLabel: "0:03",
    label: "Kandidat Koksidiosis",
    modelClass: "fecal_blood_spot",
    confidence: 0.91,
    sizePx: 22,
    severity: "Bahaya",
    xPct: 24,
    yPct: 31,
    wPct: 12,
    hPct: 15,
    cropImageSrc: "/captures/feses-koksidiosis.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai sekam Zona B menampilkan titik kotoran kemerahan pekat",
    reason:
      "Bercak merah kecokelatan pekat tampak kontras di atas sekam kering di bawah LED 5000K. Pola ini masuk kandidat berak darah (koksidiosis) untuk dicek langsung di kandang.",
    dictionarySlug: "koksidiosis",
  },
  {
    id: "spot-b-2",
    spotNumber: 2,
    timeSec: 7,
    timeLabel: "0:07",
    label: "Feses Kemerahan",
    modelClass: "fecal_blood_spot",
    confidence: 0.87,
    sizePx: 19,
    severity: "Bahaya",
    xPct: 28,
    yPct: 70,
    wPct: 11,
    hPct: 14,
    cropImageSrc: "/captures/feses-koksidiosis.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai sekam Zona B menampilkan titik feses kemerahan kedua",
    reason:
      "Titik kemerahan kedua muncul berdekatan di jalur tengah. Kemunculan lebih dari satu titik pada satu petak menguatkan perlunya pemeriksaan fisik dan konsultasi dokter hewan.",
    dictionarySlug: "koksidiosis",
  },
  {
    id: "spot-b-3",
    spotNumber: 3,
    timeSec: 11,
    timeLabel: "0:11",
    label: "Kandidat Feses Kehijauan",
    modelClass: "fecal_green_candidate",
    confidence: 0.83,
    sizePx: 18,
    severity: "Bahaya",
    xPct: 60,
    yPct: 27,
    wPct: 11,
    hPct: 14,
    cropImageSrc: "/captures/sekam-lembap.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai sekam Zona B menampilkan kandidat feses kehijauan encer",
    reason:
      "Rona hijau gelap agak encer terlihat di tepi sekam jalur tengah. Perlu verifikasi langsung karena feses kehijauan dapat berkaitan dengan penurunan nafsu makan atau infeksi pencernaan.",
    dictionarySlug: "nd",
  },
];

const ZONA_F_SPOTS: FecalSpotDetection[] = [
  {
    id: "spot-f-1",
    spotNumber: 1,
    timeSec: 4,
    timeLabel: "0:04",
    label: "Sekam Menggumpal Lembap",
    modelClass: "wet_clumped_litter",
    confidence: 0.87,
    sizePx: 24,
    severity: "Waspada",
    xPct: 18,
    yPct: 40,
    wPct: 14,
    hPct: 18,
    cropImageSrc: "/captures/sekam-lembap.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai Zona F memperlihatkan sekam gelap menggumpal dan basah",
    reason:
      "Permukaan sekam di bawah jalur nipple drinker tampak lebih gelap, padat, dan menggumpal. Area basah mempercepat kenaikan kelembapan dan tren amonia.",
    dictionarySlug: "kolibasilosis",
  },
  {
    id: "spot-f-2",
    spotNumber: 2,
    timeSec: 9,
    timeLabel: "0:09",
    label: "Kandidat Feses Cair",
    modelClass: "fecal_watery_candidate",
    confidence: 0.81,
    sizePx: 17,
    severity: "Waspada",
    xPct: 34,
    yPct: 74,
    wPct: 14,
    hPct: 16,
    cropImageSrc: "/captures/sekam-lembap.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai Zona F menampilkan kandidat feses cair berair",
    reason:
      "Bercak feses bertepi cair menyebar di sekitar sekam basah. Periksa potensi kebocoran nipple dan amati apakah kotoran cair berlanjut pada pengecekan berikutnya.",
    dictionarySlug: "kolibasilosis",
  },
];

const ZONA_A_SPOTS: FecalSpotDetection[] = [
  {
    id: "spot-a-1",
    spotNumber: 1,
    timeSec: 3,
    timeLabel: "0:03",
    label: "Feses Padat Normal",
    modelClass: "fecal_normal",
    confidence: 0.93,
    sizePx: 21,
    severity: "Aman",
    xPct: 70,
    yPct: 54,
    wPct: 15,
    hPct: 18,
    cropImageSrc: "/captures/feses-normal-sekam.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai Zona A memperlihatkan feses padat normal kecokelatan dengan ujung putih urat",
    reason:
      "Bentuk feses padat kecokelatan dengan lapisan putih normal tanpa rona merah pekat maupun genangan cair. Sekam di sekelilingnya kering dan gembur.",
    dictionarySlug: "koksidiosis",
  },
  {
    id: "spot-a-2",
    spotNumber: 2,
    timeSec: 7,
    timeLabel: "0:07",
    label: "Sekam Kering Merata",
    modelClass: "fecal_normal",
    confidence: 0.91,
    sizePx: 20,
    severity: "Aman",
    xPct: 22,
    yPct: 62,
    wPct: 14,
    hPct: 16,
    cropImageSrc: "/captures/feses-normal-sekam.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai Zona A memperlihatkan sekam padi kering merata",
    reason:
      "Tekstur sekam tampak cerah, kering, dan tidak menggumpal. Tidak ditemukan kandidat feses berdarah, kehijauan, maupun diare cair di area ini.",
    dictionarySlug: "kolibasilosis",
  },
];

const ZONA_C_SPOTS: FecalSpotDetection[] = [
  {
    id: "spot-c-1",
    spotNumber: 1,
    timeSec: 5,
    timeLabel: "0:05",
    label: "Feses Encer Ringan",
    modelClass: "fecal_watery_candidate",
    confidence: 0.8,
    sizePx: 18,
    severity: "Waspada",
    xPct: 30,
    yPct: 48,
    wPct: 14,
    hPct: 16,
    cropImageSrc: "/captures/sekam-lembap.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai Zona C memperlihatkan kandidat feses encer ringan",
    reason:
      "Terdeteksi bercak feses sedikit encer di sisi tirai tengah saat suhu kandang mulai hangat. Bisa berkaitan dengan peningkatan konsumsi minum saat suhu naik.",
    dictionarySlug: "kolibasilosis",
  },
  {
    id: "spot-c-2",
    spotNumber: 2,
    timeSec: 10,
    timeLabel: "0:10",
    label: "Feses Padat Normal",
    modelClass: "fecal_normal",
    confidence: 0.89,
    sizePx: 20,
    severity: "Aman",
    xPct: 64,
    yPct: 56,
    wPct: 14,
    hPct: 16,
    cropImageSrc: "/captures/feses-normal-sekam.png",
    cropImageAlt:
      "Potongan gambar kamera RGB 45 derajat lantai Zona C menampilkan feses padat normal di sekam kering",
    reason:
      "Sebagian besar permukaan lantai di sisi tengah masih menampakkan feses padat normal dan sekam cukup kering.",
    dictionarySlug: "koksidiosis",
  },
];

export const FIELD_DEMO_CLIPS: FecalVideoDemoClip[] = [
  {
    id: "clip-b",
    zone: "B",
    title: "Kandidat Feses Berdarah & Kehijauan",
    subtitle: "Jalur 2 · sekitar 12 m dari pintu · Kamera RGB 45° Lantai",
    videoSrc: "/videos/pio-zona-b.mp4",
    durationSec: 14,
    posterSrc: "/captures/feses-koksidiosis.png",
    videoAttribution: PIO_ATTRIBUTION,
    imageSrc: "/captures/feses-koksidiosis.png",
    imageAlt:
      "Tangkapan kamera RGB 45 derajat lantai sekam Zona B menampilkan kandidat kotoran kemerahan di bawah lampu LED 5000K",
    modelName: "YOLO11-Nano INT8 · CV Feses RGB",
    status: "Bahaya",
    spots: ZONA_B_SPOTS,
    boxes: spotsToBoxes(ZONA_B_SPOTS),
    tempC: 31.8,
    humidityPct: 86,
    ammoniaTrend: "Lonjakan tinggi",
    obstacleCm: 48,
    dictionarySlug: "koksidiosis",
    dictionaryLabel: "Koksidiosis (Berak Darah)",
    steps: [
      "Periksa titik lantai sekam pada radius 2 sampai 3 meter di Zona B untuk memastikan bercak kemerahan atau kehijauan",
      "Catat jumlah titik feses abnormal dan cek kelancaran air minum serta kualitas sekam di jalur tengah",
      "Pisahkan ayam yang tampak lemah ke petak karantina dan kirim ringkasan temuan ke dokter hewan",
    ],
  },
  {
    id: "clip-f",
    zone: "F",
    title: "Sekam Lembap & Kandidat Feses Cair",
    subtitle: "Jalur 2 balik · bawah jalur nipple drinker · Kamera RGB 45° Lantai",
    videoSrc: "/videos/pio-zona-f.mp4",
    durationSec: 14,
    posterSrc: "/captures/sekam-lembap.png",
    videoAttribution: PIO_ATTRIBUTION,
    imageSrc: "/captures/sekam-lembap.png",
    imageAlt:
      "Tangkapan kamera RGB 45 derajat lantai Zona F menampilkan sekam gelap menggumpal dan basah di bawah jalur nipple drinker",
    modelName: "YOLO11-Nano INT8 · CV Feses RGB",
    status: "Waspada",
    spots: ZONA_F_SPOTS,
    boxes: spotsToBoxes(ZONA_F_SPOTS),
    tempC: 29.2,
    humidityPct: 82,
    ammoniaTrend: "Cenderung naik",
    obstacleCm: 52,
    dictionarySlug: "kolibasilosis",
    dictionaryLabel: "Diare & Sekam Lembap",
    steps: [
      "Periksa apakah ada nipple drinker yang menetes atau bocor di Zona F",
      "Taburkan sekam kering baru dan aduk ringan bagian yang menggumpal",
      "Pantau kelembapan dan tren NH3 ulang dalam 2 jam setelah perbaikan sekam",
    ],
  },
  {
    id: "clip-a",
    zone: "A",
    title: "Sekam Kering & Feses Padat Normal",
    subtitle: "Jalur 1 · dekat pintu barat · Kamera RGB 45° Lantai",
    videoSrc: "/videos/kandang-zona-a.mp4",
    durationSec: 10,
    posterSrc: "/captures/feses-normal-sekam.png",
    videoAttribution: WIKIMEDIA_ATTRIBUTION,
    imageSrc: "/captures/feses-normal-sekam.png",
    imageAlt:
      "Tangkapan kamera RGB 45 derajat lantai Zona A memperlihatkan sekam padi kering keemasan dengan feses broiler normal",
    modelName: "YOLO11-Nano INT8 · CV Feses RGB",
    status: "Aman",
    spots: ZONA_A_SPOTS,
    boxes: spotsToBoxes(ZONA_A_SPOTS),
    tempC: 27.1,
    humidityPct: 64,
    ammoniaTrend: "Stabil",
    obstacleCm: 78,
    dictionarySlug: "koksidiosis",
    dictionaryLabel: "Panduan Kualitas Sekam & Feses",
    steps: [
      "Pertahankan jadwal pembalikan sekam rutin agar lantai tetap kering dan gembur",
      "Lanjutkan inspeksi kamera RGB ke jalur tengah untuk memantau zona prioritas",
    ],
  },
  {
    id: "clip-c",
    zone: "C",
    title: "Feses Encer Ringan & Area Hangat",
    subtitle: "Jalur 3 · sisi tirai tengah · Kamera RGB 45° Lantai",
    videoSrc: "/videos/pio-zona-f.mp4",
    durationSec: 14,
    posterSrc: "/captures/sekam-lembap.png",
    videoAttribution: PIO_ATTRIBUTION,
    imageSrc: "/captures/sekam-lembap.png",
    imageAlt:
      "Tangkapan kamera RGB 45 derajat lantai Zona C memperlihatkan kandidat feses encer ringan di sisi tirai tengah",
    modelName: "YOLO11-Nano INT8 · CV Feses RGB",
    status: "Waspada",
    spots: ZONA_C_SPOTS,
    boxes: spotsToBoxes(ZONA_C_SPOTS),
    tempC: 29.6,
    humidityPct: 79,
    ammoniaTrend: "Cenderung naik",
    obstacleCm: 64,
    dictionarySlug: "kolibasilosis",
    dictionaryLabel: "Diare & Sekam Lembap",
    steps: [
      "Buka sedikit tirai samping atau tambah aliran angin agar suhu Zona C turun ke target umur",
      "Periksa apakah bercak feses encer bertambah di bawah jalur minum sisi tengah",
      "Taburkan sekam kering tipis bila kelembapan lantai terus meningkat",
    ],
  },
];

const EXTRA_ZONE_CLIMATE: Record<
  string,
  { tempC: number; humidityPct: number; obstacleCm: number; subtitle: string }
> = {
  D: {
    tempC: 27.4,
    humidityPct: 66,
    obstacleCm: 74,
    subtitle: "Jalur 4 · ujung timur · sekam kering dan ventilasi lancar",
  },
  E: {
    tempC: 26.9,
    humidityPct: 63,
    obstacleCm: 82,
    subtitle: "Jalur 1 balik · dekat pintu · feses padat normal",
  },
  G: {
    tempC: 27.3,
    humidityPct: 65,
    obstacleCm: 76,
    subtitle: "Jalur 3 balik · tengah · sekam kering stabil",
  },
  H: {
    tempC: 27.6,
    humidityPct: 67,
    obstacleCm: 68,
    subtitle: "Jalur 4 balik · dekat exhaust · suhu dan sekam sesuai target",
  },
};

export function getDemoClipForZone(zone: string): FecalVideoDemoClip {
  const code = zone.trim().toUpperCase() || "B";
  const exact = FIELD_DEMO_CLIPS.find((c) => c.zone === code);
  if (exact) return exact;

  const base =
    FIELD_DEMO_CLIPS.find((c) => c.zone === "A") ?? FIELD_DEMO_CLIPS[0];
  const extra = EXTRA_ZONE_CLIMATE[code];

  return {
    ...base,
    id: `clip-${code.toLowerCase()}`,
    zone: code,
    subtitle:
      extra?.subtitle ??
      `Petak zona ${code} · lantai sekam dan feses terpantau stabil`,
    tempC: extra?.tempC ?? base.tempC,
    humidityPct: extra?.humidityPct ?? base.humidityPct,
    obstacleCm: extra?.obstacleCm ?? base.obstacleCm,
  };
}

/**
 * Temperature-Humidity Index (THI) for broiler heat-stress screening.
 * Formula: THI = 0.8 * T + (RH / 100) * (T - 14.4) + 46.4
 */
export function computeThi(tempC: number, humidityPct: number): number {
  const raw = 0.8 * tempC + (humidityPct / 100) * (tempC - 14.4) + 46.4;
  return Math.round(raw * 10) / 10;
}

export function getThiStatus(thi: number): {
  status: "Aman" | "Waspada" | "Bahaya";
  label: string;
  detail: string;
} {
  if (thi >= 84) {
    return {
      status: "Bahaya",
      label: "Stres panas berat (THI >= 84)",
      detail:
        "Risiko stres panas tinggi yang sering memicu minum berlebih dan feses lebih cair. Optimalkan kipas dan ventilasi.",
    };
  }
  if (thi > 79) {
    return {
      status: "Waspada",
      label: "Waspada stres panas (THI > 79)",
      detail:
        "Kombinasi suhu dan kelembapan mulai melewati ambang nyaman broiler. Pantau aliran udara dan kadar air sekam.",
    };
  }
  return {
    status: "Aman",
    label: "Nyaman termal (THI <= 79)",
    detail:
      "Kombinasi suhu dan kelembapan berada dalam rentang nyaman untuk menjaga kondisi sekam tetap kering.",
  };
}

function getAgeTargetLocal(
  day: number,
  strain: BroilerStrain
): Pick<AgeStandardTarget, "minTempC" | "maxTempC"> {
  const isRoss = strain === "Ross 308";
  if (day <= 7) {
    return { minTempC: isRoss ? 30.0 : 31.0, maxTempC: isRoss ? 32.5 : 33.0 };
  }
  if (day <= 14) {
    return { minTempC: isRoss ? 28.0 : 28.5, maxTempC: isRoss ? 30.0 : 30.5 };
  }
  if (day <= 21) {
    return { minTempC: isRoss ? 25.5 : 26.0, maxTempC: isRoss ? 27.5 : 28.0 };
  }
  if (day <= 28) {
    return { minTempC: 23.0, maxTempC: 25.5 };
  }
  return { minTempC: 20.5, maxTempC: 23.5 };
}

function getDayFromDocLocal(docEntryDate: string): number {
  if (!docEntryDate) return 1;
  const start = new Date(docEntryDate).getTime();
  if (Number.isNaN(start)) return 1;
  const diffDays = Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

const AMMONIA_RANK: Record<
  "Stabil" | "Cenderung naik" | "Lonjakan tinggi",
  number
> = {
  Stabil: 0,
  "Cenderung naik": 1,
  "Lonjakan tinggi": 2,
};

export function computeBarnSummary(
  barn: BarnProfile,
  zones: ZoneTelemetry[],
  findings: FindingItem[]
): {
  avgTempC: number;
  peakTempC: number;
  peakZoneCode: string;
  avgHumidityPct: number;
  maxThi: number;
  thiInfo: { status: "Aman" | "Waspada" | "Bahaya"; label: string; detail: string };
  overallThermalFit: ThermalFit;
  worstAmmoniaTrend: "Stabil" | "Cenderung naik" | "Lonjakan tinggi";
  criticalZones: string[];
  pendingCount: number;
  fecalAlertZones: string[];
  totalFecalCandidates: number;
  fcrEstimate: number;
} {
  const day = getDayFromDocLocal(barn.docEntryDate);
  const target = getAgeTargetLocal(day, barn.strain);

  if (zones.length === 0) {
    const fallbackTemp = Number(
      ((target.minTempC + target.maxTempC) / 2).toFixed(1)
    );
    const fallbackThi = computeThi(fallbackTemp, 65);
    return {
      avgTempC: fallbackTemp,
      peakTempC: fallbackTemp,
      peakZoneCode: "A",
      avgHumidityPct: 65,
      maxThi: fallbackThi,
      thiInfo: getThiStatus(fallbackThi),
      overallThermalFit: "Sesuai Standar Umur",
      worstAmmoniaTrend: "Stabil",
      criticalZones: [],
      pendingCount: 0,
      fecalAlertZones: [],
      totalFecalCandidates: 0,
      fcrEstimate: barn.abkNote.fcrEstimate,
    };
  }

  let tempSum = 0;
  let humSum = 0;
  let peakTempC = zones[0].tempC;
  let peakZoneCode = zones[0].code;
  let maxThi = computeThi(zones[0].tempC, zones[0].humidityPct);
  let worstAmmoniaTrend: "Stabil" | "Cenderung naik" | "Lonjakan tinggi" =
    "Stabil";
  const bahayaZones: string[] = [];
  const waspadaZones: string[] = [];
  const fecalAlertZones: string[] = [];
  let totalFecalCandidates = 0;

  for (const z of zones) {
    tempSum += z.tempC;
    humSum += z.humidityPct;
    if (z.tempC > peakTempC) {
      peakTempC = z.tempC;
      peakZoneCode = z.code;
    }
    const zoneThi = computeThi(z.tempC, z.humidityPct);
    if (zoneThi > maxThi) {
      maxThi = zoneThi;
    }
    if (AMMONIA_RANK[z.ammoniaTrend] > AMMONIA_RANK[worstAmmoniaTrend]) {
      worstAmmoniaTrend = z.ammoniaTrend;
    }
    if (z.status === "Bahaya") {
      bahayaZones.push(z.code);
    } else if (z.status === "Waspada") {
      waspadaZones.push(z.code);
    }
    if (z.fecalCandidates > 0 || z.fecalStatus !== "Feses Normal") {
      fecalAlertZones.push(z.code);
    }
    totalFecalCandidates += Math.max(0, z.fecalCandidates);
  }

  const avgTempC = Math.round((tempSum / zones.length) * 10) / 10;
  const avgHumidityPct = Math.round(humSum / zones.length);

  let overallThermalFit: ThermalFit = "Sesuai Standar Umur";
  if (avgTempC < target.minTempC) {
    overallThermalFit = "Terlalu Dingin";
  } else if (avgTempC > target.maxTempC) {
    overallThermalFit = "Terlalu Panas";
  }

  const pendingCount = findings.filter(
    (f) => f.barnId === barn.id && f.bucket === "perlu-dicek"
  ).length;

  return {
    avgTempC,
    peakTempC: Math.round(peakTempC * 10) / 10,
    peakZoneCode,
    avgHumidityPct,
    maxThi,
    thiInfo: getThiStatus(maxThi),
    overallThermalFit,
    worstAmmoniaTrend,
    criticalZones: [...bahayaZones, ...waspadaZones],
    pendingCount,
    fecalAlertZones,
    totalFecalCandidates,
    fcrEstimate: barn.abkNote.fcrEstimate,
  };
}

/**
 * Validates and normalizes an Edge Rover HTTP/HTTPS endpoint URL.
 * Rejects relative paths, non-HTTP(S) schemes, embedded credentials, and same-origin URLs.
 */
export function normalizeValidHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password || !parsed.hostname) {
      return null;
    }
    if (
      typeof window !== "undefined" &&
      window.location?.origin &&
      parsed.origin === window.location.origin
    ) {
      return null;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return null;
  }
}

function rgbToHsv(
  r: number,
  g: number,
  b: number
): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) {
      h = ((gn - bn) / d) % 6;
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

/**
 * Real-time RGB/HSV pixel-grid heuristic scanner for live RGB camera frames:
 * - fecal_blood_spot: dark crimson / rust patches
 * - fecal_green_candidate: dark greenish diarrhea tint
 * - wet_clumped_litter / fecal_watery_candidate: dark low-value clumped patches relative to floor luma
 * - fecal_normal: compact earthy brown dropping cluster when no abnormal clusters are found
 */
export function analyzeLiveFecalHeuristics(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): BoundingBox[] {
  if (width < 32 || height < 32) return [];

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, width, height);
  } catch {
    return [];
  }

  const data = imgData.data;
  const cols = 16;
  const rows = 9;
  const cellW = width / cols;
  const cellH = height / rows;

  const bloodScores = new Float32Array(cols * rows);
  const greenScores = new Float32Array(cols * rows);
  const wetScores = new Float32Array(cols * rows);
  const normalScores = new Float32Array(cols * rows);

  // First pass: estimate floor mean luma
  let totalLuma = 0;
  let sampleCount = 0;
  const coarseStep = Math.max(4, Math.floor(Math.min(width, height) / 48));
  for (let y = 0; y < height; y += coarseStep) {
    for (let x = 0; x < width; x += coarseStep) {
      const idx = (y * width + x) * 4;
      totalLuma +=
        0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      sampleCount++;
    }
  }
  const meanLuma = sampleCount > 0 ? totalLuma / sampleCount : 120;

  // Second pass: classify sampled RGB/HSV pixels inside each grid cell
  const strideX = Math.max(2, Math.floor(cellW / 8));
  const strideY = Math.max(2, Math.floor(cellH / 6));

  for (let gy = 0; gy < rows; gy++) {
    const y0 = Math.floor(gy * cellH);
    const y1 = Math.min(height, Math.floor((gy + 1) * cellH));
    for (let gx = 0; gx < cols; gx++) {
      const x0 = Math.floor(gx * cellW);
      const x1 = Math.min(width, Math.floor((gx + 1) * cellW));

      let hitsBlood = 0;
      let hitsGreen = 0;
      let hitsWet = 0;
      let hitsNormal = 0;
      let cellPixels = 0;

      for (let y = y0; y < y1; y += strideY) {
        for (let x = x0; x < x1; x += strideX) {
          const idx = (y * width + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const { h, s, v } = rgbToHsv(r, g, b);
          cellPixels++;

          const isCrimsonRust =
            (h <= 18 || h >= 342) &&
            s >= 0.28 &&
            v >= 0.16 &&
            v <= 0.82 &&
            r - g > 20 &&
            r - b > 24 &&
            r > g * 1.22;

          const isGreenDiarrhea =
            h >= 68 &&
            h <= 158 &&
            s >= 0.24 &&
            v >= 0.14 &&
            v <= 0.72 &&
            g > r * 1.12 &&
            g > b * 1.12;

          const isDarkWetPatch =
            luma < Math.max(58, meanLuma * 0.56) &&
            v < 0.36 &&
            Math.abs(r - g) < 34;

          const isEarthyNormal =
            h >= 22 &&
            h <= 46 &&
            s >= 0.22 &&
            s <= 0.62 &&
            v >= 0.28 &&
            v <= 0.65 &&
            luma < meanLuma * 0.92;

          if (isCrimsonRust) {
            hitsBlood++;
          } else if (isGreenDiarrhea) {
            hitsGreen++;
          } else if (isDarkWetPatch) {
            hitsWet++;
          } else if (isEarthyNormal) {
            hitsNormal++;
          }
        }
      }

      const cellIdx = gy * cols + gx;
      if (cellPixels > 0) {
        bloodScores[cellIdx] = hitsBlood / cellPixels;
        greenScores[cellIdx] = hitsGreen / cellPixels;
        wetScores[cellIdx] = hitsWet / cellPixels;
        normalScores[cellIdx] = hitsNormal / cellPixels;
      }
    }
  }

  type Cluster = {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    avgScore: number;
    cells: number;
  };

  const extractClusters = (
    scores: Float32Array,
    threshold: number,
    maxCellRatio = 0.52
  ): Cluster[] => {
    const visited = new Uint8Array(cols * rows);
    const clusters: Cluster[] = [];

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const startIdx = gy * cols + gx;
        if (visited[startIdx] || scores[startIdx] < threshold) continue;

        const queue: [number, number][] = [[gx, gy]];
        visited[startIdx] = 1;
        let minX = gx;
        let maxX = gx;
        let minY = gy;
        let maxY = gy;
        let scoreSum = 0;
        let count = 0;

        while (queue.length > 0) {
          const current = queue.shift();
          if (!current) break;
          const [cx, cy] = current;
          const cIdx = cy * cols + cx;
          scoreSum += scores[cIdx];
          count++;
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;

          const neighbors: [number, number][] = [
            [cx + 1, cy],
            [cx - 1, cy],
            [cx, cy + 1],
            [cx, cy - 1],
          ];
          for (const [nx, ny] of neighbors) {
            if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
            const nIdx = ny * cols + nx;
            if (!visited[nIdx] && scores[nIdx] >= threshold) {
              visited[nIdx] = 1;
              queue.push([nx, ny]);
            }
          }
        }

        if (count >= 2 && count <= Math.floor(cols * rows * maxCellRatio)) {
          clusters.push({
            minX,
            maxX,
            minY,
            maxY,
            avgScore: scoreSum / count,
            cells: count,
          });
        }
      }
    }

    return clusters.sort((a, b) => b.cells * b.avgScore - a.cells * a.avgScore);
  };

  const toBoxCoords = (c: Cluster) => {
    const xPct = Math.max(4, Math.round((c.minX / cols) * 100));
    const yPct = Math.max(6, Math.round((c.minY / rows) * 100));
    const wPct = Math.min(
      96 - xPct,
      Math.max(12, Math.round(((c.maxX - c.minX + 1) / cols) * 100))
    );
    const hPct = Math.min(
      92 - yPct,
      Math.max(14, Math.round(((c.maxY - c.minY + 1) / rows) * 100))
    );
    return { xPct, yPct, wPct, hPct };
  };

  const results: BoundingBox[] = [];

  const bloodClusters = extractClusters(bloodScores, 0.2);
  for (let i = 0; i < Math.min(2, bloodClusters.length); i++) {
    const c = bloodClusters[i];
    const coords = toBoxCoords(c);
    const conf = Math.min(
      0.92,
      Math.max(0.64, Number((0.58 + c.avgScore * 0.52).toFixed(2)))
    );
    results.push({
      id: `live-blood-${i + 1}`,
      label: "Kandidat Feses Kemerahan",
      modelClass: "fecal_blood_spot",
      confidence: conf,
      ...coords,
      severity: conf >= 0.75 ? "Bahaya" : "Waspada",
    });
  }

  const greenClusters = extractClusters(greenScores, 0.24);
  if (results.length < 3 && greenClusters.length > 0) {
    const c = greenClusters[0];
    const coords = toBoxCoords(c);
    const conf = Math.min(
      0.89,
      Math.max(0.62, Number((0.55 + c.avgScore * 0.48).toFixed(2)))
    );
    results.push({
      id: "live-green-1",
      label: "Kandidat Feses Kehijauan",
      modelClass: "fecal_green_candidate",
      confidence: conf,
      ...coords,
      severity: conf >= 0.78 ? "Bahaya" : "Waspada",
    });
  }

  if (results.length < 3) {
    const wetClusters = extractClusters(wetScores, 0.34);
    if (wetClusters.length > 0) {
      const c = wetClusters[0];
      const coords = toBoxCoords(c);
      const isCompact = c.cells <= 6;
      const conf = Math.min(
        0.86,
        Math.max(0.6, Number((0.54 + c.avgScore * 0.42).toFixed(2)))
      );
      results.push({
        id: "live-wet-1",
        label: isCompact
          ? "Kandidat Feses Cair"
          : "Sekam Menggumpal Lembap",
        modelClass: isCompact ? "fecal_watery_candidate" : "wet_clumped_litter",
        confidence: conf,
        ...coords,
        severity: "Waspada",
      });
    }
  }

  if (results.length === 0) {
    const normalClusters = extractClusters(normalScores, 0.36, 0.22);
    if (normalClusters.length > 0) {
      const c = normalClusters[0];
      const coords = toBoxCoords(c);
      results.push({
        id: "live-normal-1",
        label: "Feses Padat Normal",
        modelClass: "fecal_normal",
        confidence: Math.min(
          0.9,
          Math.max(0.7, Number((0.66 + c.avgScore * 0.32).toFixed(2)))
        ),
        ...coords,
        severity: "Aman",
      });
    }
  }

  return results;
}
