import { NextResponse } from "next/server";

export type WeatherForecastPayload = {
  source: "bmkg-open-meteo" | "open-meteo" | "offline-cache";
  attribution: string;
  locationName: string;
  currentTempC: number;
  peakTempC: number;
  peakHour: string;
  conditionLabel: string;
  days: {
    dayLabel: string;
    summary: string;
    maxTempC: number;
    status: "Aman" | "Waspada" | "Bahaya";
  }[];
};

type RegionPreset = {
  key: string;
  adm4: string;
  lat: number;
  lon: number;
  locationName: string;
  fallbackCurrentC: number;
  fallbackPeakC: number;
};

const REGION_PRESETS: RegionPreset[] = [
  {
    key: "ciampea",
    adm4: "32.01.15.2001",
    lat: -6.55,
    lon: 106.72,
    locationName: "Ciampea, Bogor",
    fallbackCurrentC: 29.4,
    fallbackPeakC: 34,
  },
  {
    key: "dramaga",
    adm4: "32.01.30.2001",
    lat: -6.56,
    lon: 106.73,
    locationName: "Dramaga, Bogor",
    fallbackCurrentC: 28.8,
    fallbackPeakC: 33,
  },
  {
    key: "bogor",
    adm4: "32.71.04.1001",
    lat: -6.597,
    lon: 106.806,
    locationName: "Bogor, Jawa Barat",
    fallbackCurrentC: 28.6,
    fallbackPeakC: 33,
  },
  {
    key: "depok",
    adm4: "32.76.01.1001",
    lat: -6.402,
    lon: 106.794,
    locationName: "Depok, Jawa Barat",
    fallbackCurrentC: 30.2,
    fallbackPeakC: 34,
  },
  {
    key: "bandung",
    adm4: "32.73.01.1001",
    lat: -6.917,
    lon: 107.619,
    locationName: "Bandung, Jawa Barat",
    fallbackCurrentC: 25.4,
    fallbackPeakC: 30,
  },
  {
    key: "surabaya",
    adm4: "35.78.01.1001",
    lat: -7.257,
    lon: 112.752,
    locationName: "Surabaya, Jawa Timur",
    fallbackCurrentC: 31.4,
    fallbackPeakC: 35,
  },
  {
    key: "malang",
    adm4: "35.73.01.1001",
    lat: -7.966,
    lon: 112.632,
    locationName: "Malang, Jawa Timur",
    fallbackCurrentC: 26.2,
    fallbackPeakC: 31,
  },
];

type BmkgSlot = {
  t?: number;
  weather_desc?: string;
  local_datetime?: string;
};

type BmkgApiResponse = {
  lokasi?: {
    desa?: string;
    kecamatan?: string;
    kotkab?: string;
  };
  data?: {
    lokasi?: {
      desa?: string;
      kecamatan?: string;
      kotkab?: string;
    };
    cuaca?: BmkgSlot[][];
  }[];
};

type OpenMeteoResponse = {
  current?: {
    temperature_2m?: number;
  };
  daily?: {
    temperature_2m_max?: number[];
    precipitation_probability_max?: number[];
  };
};

function resolveRegion(lokasiParam: string | null): RegionPreset {
  if (!lokasiParam) return REGION_PRESETS[0];
  const normalized = lokasiParam.toLowerCase().trim();
  for (const preset of REGION_PRESETS) {
    if (normalized.includes(preset.key)) {
      return preset;
    }
  }
  return REGION_PRESETS[0];
}

function classifyDayStatus(maxTempC: number): "Aman" | "Waspada" | "Bahaya" {
  if (maxTempC >= 35) return "Bahaya";
  if (maxTempC >= 33) return "Waspada";
  return "Aman";
}

function buildOfflineFallback(region: RegionPreset): WeatherForecastPayload {
  const day1 = region.fallbackPeakC;
  const day2 = Math.max(28, day1 - 2);
  const day3 = Math.max(29, day1 - 1);

  return {
    source: "offline-cache",
    attribution: "Cache Offline Lokal · Tersimpan di perangkat",
    locationName: region.locationName,
    currentTempC: region.fallbackCurrentC,
    peakTempC: day1,
    peakHour: "13.00",
    conditionLabel: day1 >= 33 ? "Cerah terik siang hari" : "Berawan hangat",
    days: [
      {
        dayLabel: "Hari ini",
        summary: `Panas sampai ${day1} °C pukul 13.00`,
        maxTempC: day1,
        status: classifyDayStatus(day1),
      },
      {
        dayLabel: "Besok",
        summary: `${day2} °C, hujan ringan sore hari`,
        maxTempC: day2,
        status: classifyDayStatus(day2),
      },
      {
        dayLabel: "Lusa",
        summary: `${day3} °C, cerah berawan`,
        maxTempC: day3,
        status: classifyDayStatus(day3),
      },
    ],
  };
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs: number
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 1800 },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractPeakHourFromBmkg(slots: BmkgSlot[]): string {
  let maxT = -Infinity;
  let bestHour = "13.00";
  for (const slot of slots) {
    if (typeof slot.t === "number" && slot.t > maxT) {
      maxT = slot.t;
      const dt = slot.local_datetime ?? "";
      const timeMatch = dt.match(/(\d{2}):(\d{2})/);
      if (timeMatch) {
        bestHour = `${timeMatch[1]}.${timeMatch[2]}`;
      }
    }
  }
  return bestHour;
}

function parseOpenMeteoDays(
  om: OpenMeteoResponse | null,
  fallbackPeak: number
): WeatherForecastPayload["days"] {
  const labels = ["Hari ini", "Besok", "Lusa"];
  const maxTemps = om?.daily?.temperature_2m_max ?? [
    fallbackPeak,
    Math.max(28, fallbackPeak - 2),
    Math.max(29, fallbackPeak - 1),
  ];
  const rainProb = om?.daily?.precipitation_probability_max ?? [20, 60, 30];

  return labels.map((dayLabel, idx) => {
    const t = Math.round(maxTemps[idx] ?? fallbackPeak);
    const rain = rainProb[idx] ?? 25;
    const weatherNote =
      rain >= 55
        ? "potensi hujan sore"
        : t >= 34
          ? "puncak pukul 13.00"
          : "cerah berawan";
    return {
      dayLabel,
      summary:
        idx === 0 && t >= 33
          ? `Panas sampai ${t} °C pukul 13.00`
          : `${t} °C, ${weatherNote}`,
      maxTempC: t,
      status: classifyDayStatus(t),
    };
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const region = resolveRegion(searchParams.get("lokasi"));

  const bmkgUrl = `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${encodeURIComponent(
    region.adm4
  )}`;
  const openMeteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${region.lat}&longitude=${region.lon}&models=ecmwf_ifs025&current=temperature_2m&daily=temperature_2m_max,precipitation_probability_max&timezone=Asia%2FJakarta&forecast_days=3`;

  const [bmkgResult, openMeteoResult] = await Promise.all([
    fetchJsonWithTimeout<BmkgApiResponse>(bmkgUrl, 2500),
    fetchJsonWithTimeout<OpenMeteoResponse>(openMeteoUrl, 2500),
  ]);

  const bmkgEntry = bmkgResult?.data?.[0];
  const bmkgDaysRaw = bmkgEntry?.cuaca;
  const openMeteoDays = openMeteoResult
    ? parseOpenMeteoDays(openMeteoResult, region.fallbackPeakC)
    : null;

  if (Array.isArray(bmkgDaysRaw) && bmkgDaysRaw.length > 0) {
    const labels = ["Hari ini", "Besok", "Lusa"];
    const day0Slots = bmkgDaysRaw[0] ?? [];
    const firstSlot = day0Slots[0];
    const currentFromBmkg =
      typeof firstSlot?.t === "number" ? firstSlot.t : null;
    const currentFromOm =
      typeof openMeteoResult?.current?.temperature_2m === "number"
        ? Math.round(openMeteoResult.current.temperature_2m * 10) / 10
        : null;
    const currentTempC =
      currentFromOm ?? currentFromBmkg ?? region.fallbackCurrentC;

    const peakHour = extractPeakHourFromBmkg(day0Slots);
    const days: WeatherForecastPayload["days"] = labels.map((dayLabel, idx) => {
      const slots = bmkgDaysRaw[idx];
      if (Array.isArray(slots) && slots.length > 0) {
        const temps = slots
          .map((s) => s.t)
          .filter((v): v is number => typeof v === "number");
        const maxT =
          temps.length > 0
            ? Math.round(Math.max(...temps))
            : openMeteoDays?.[idx]?.maxTempC ?? region.fallbackPeakC;
        const middaySlot = slots[Math.min(2, slots.length - 1)] ?? slots[0];
        const desc = (middaySlot?.weather_desc ?? "Cerah berawan").toLowerCase();
        return {
          dayLabel,
          summary:
            idx === 0 && maxT >= 33
              ? `Panas sampai ${maxT} °C pukul ${peakHour} (${desc})`
              : `${maxT} °C, ${desc}`,
          maxTempC: maxT,
          status: classifyDayStatus(maxT),
        };
      }
      return (
        openMeteoDays?.[idx] ?? {
          dayLabel,
          summary: `${region.fallbackPeakC} °C, cerah berawan`,
          maxTempC: region.fallbackPeakC,
          status: classifyDayStatus(region.fallbackPeakC),
        }
      );
    });

    const bmkgLoc = bmkgEntry?.lokasi ?? bmkgResult?.lokasi;
    const resolvedName =
      bmkgLoc?.kecamatan && bmkgLoc?.kotkab
        ? `${bmkgLoc.kecamatan}, ${bmkgLoc.kotkab}`
        : region.locationName;

    const conditionLabel =
      firstSlot?.weather_desc ??
      (days[0].maxTempC >= 33 ? "Terik menjelang siang" : "Berawan hangat");

    return NextResponse.json({
      source: "bmkg-open-meteo",
      attribution: openMeteoResult
        ? "Sumber: BMKG (Prakiraan Publik) · Open-Meteo ECMWF IFS"
        : "Sumber: BMKG (Prakiraan Publik adm4)",
      locationName: resolvedName,
      currentTempC,
      peakTempC: days[0].maxTempC,
      peakHour,
      conditionLabel,
      days,
    } satisfies WeatherForecastPayload);
  }

  if (openMeteoResult && openMeteoDays) {
    const currentTempC =
      typeof openMeteoResult.current?.temperature_2m === "number"
        ? Math.round(openMeteoResult.current.temperature_2m * 10) / 10
        : region.fallbackCurrentC;

    return NextResponse.json({
      source: "open-meteo",
      attribution: "Sumber: Open-Meteo (ECMWF IFS) · Fallback otomatis",
      locationName: region.locationName,
      currentTempC,
      peakTempC: openMeteoDays[0].maxTempC,
      peakHour: "13.00",
      conditionLabel:
        openMeteoDays[0].maxTempC >= 33
          ? "Terik menjelang siang"
          : "Berawan hangat",
      days: openMeteoDays,
    } satisfies WeatherForecastPayload);
  }

  return NextResponse.json(buildOfflineFallback(region));
}
