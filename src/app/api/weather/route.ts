import { NextResponse } from "next/server";

export type WeatherForecastPayload = {
  source: "open-meteo" | "offline-cache";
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

const FALLBACK_BOGOR_WEATHER: WeatherForecastPayload = {
  source: "offline-cache",
  locationName: "Ciampea, Bogor",
  currentTempC: 29.4,
  peakTempC: 34.0,
  peakHour: "13.00",
  conditionLabel: "Cerah terik siang hari",
  days: [
    {
      dayLabel: "Hari ini",
      summary: "Panas sampai 34 °C pukul 13.00",
      maxTempC: 34,
      status: "Waspada",
    },
    {
      dayLabel: "Besok",
      summary: "32 °C, hujan ringan sore hari",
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

export async function GET() {
  try {
    // Bogor coordinates (-6.55, 106.72) via free Open-Meteo API
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=-6.55&longitude=106.72&current=temperature_2m&daily=temperature_2m_max,precipitation_probability_max&timezone=Asia%2FJakarta&forecast_days=3",
      { signal: controller.signal, next: { revalidate: 1800 } }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json(FALLBACK_BOGOR_WEATHER);
    }

    const json = await res.json();
    const maxTemps: number[] = json?.daily?.temperature_2m_max ?? [34, 32, 33];
    const rainProb: number[] =
      json?.daily?.precipitation_probability_max ?? [20, 65, 30];
    const currentTemp =
      typeof json?.current?.temperature_2m === "number"
        ? Math.round(json.current.temperature_2m * 10) / 10
        : 29.4;

    const labels = ["Hari ini", "Besok", "Lusa"];
    const days = labels.map((dayLabel, idx) => {
      const t = Math.round(maxTemps[idx] ?? 33);
      const rain = rainProb[idx] ?? 20;
      const status: "Aman" | "Waspada" | "Bahaya" =
        t >= 35 ? "Bahaya" : t >= 33 ? "Waspada" : "Aman";
      const weatherNote =
        rain >= 55 ? "hujan sore" : t >= 34 ? "puncak pukul 13.00" : "cerah berawan";
      return {
        dayLabel,
        summary:
          idx === 0 && t >= 33
            ? `Panas sampai ${t} °C pukul 13.00`
            : `${t} °C, ${weatherNote}`,
        maxTempC: t,
        status,
      };
    });

    return NextResponse.json({
      source: "open-meteo",
      locationName: "Bogor, Jawa Barat",
      currentTempC: currentTemp,
      peakTempC: days[0].maxTempC,
      peakHour: "13.00",
      conditionLabel:
        days[0].maxTempC >= 33 ? "Terik menjelang siang" : "Berawan hangat",
      days,
    } satisfies WeatherForecastPayload);
  } catch {
    // Graceful offline-first fallback when farm or sandbox has no internet
    return NextResponse.json(FALLBACK_BOGOR_WEATHER);
  }
}
