export interface WeatherDay {
  date: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
  conditionAr: string;
}

export interface WeatherData {
  city: string;
  currentTemp: number;
  humidity: number;
  windSpeedKmh: number;
  weatherCode: number;
  conditionAr: string;
  tempMaxToday: number;
  tempMinToday: number;
  forecast: WeatherDay[];
  lastUpdated: string;
  sourceName: string;
  sourceStatus: "live" | "cached" | "unavailable";
}

export interface CurrencyRate {
  code: string;
  nameAr: string;
  rateInEgp: number;
  changePct: number | null;
}

export interface GoldPrices {
  ounceUsd: number;
  karat24Egp: number;
  karat21Egp: number;
  karat18Egp: number;
  goldPoundEgp: number;
}

export interface EconomyData {
  gold: GoldPrices | null;
  currencies: CurrencyRate[];
  chartPoints: Array<{ label: string; usdEgp: number; gold21Egp: number }>;
  lastUpdated: string | null;
  sourceName: string;
  sourceStatus: "live" | "cached" | "unavailable";
  note?: string;
}

const WMO_AR: Record<number, string> = {
  0: "سماء صافية",
  1: "صافي غالباً",
  2: "غائم جزئياً",
  3: "غائم كلياً",
  45: "ضباب",
  48: "ضباب كثيف",
  51: "رذاذ خفيف",
  53: "رذاذ متوسط",
  55: "رذاذ غزير",
  61: "أمطار خفيفة",
  63: "أمطار متوسطة",
  65: "أمطار غزيرة",
  71: "تساقط خفيف",
  80: "زخات مطر خفيفة",
  81: "زخات مطر متوسطة",
  82: "زخات مطر غزيرة",
  95: "عاصفة رعدية",
};

let weatherCache: { data: WeatherData; fetchedAt: number } | null = null;
let economyCache: { data: EconomyData; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function getLiveWeather(): Promise<WeatherData> {
  if (weatherCache && Date.now() - weatherCache.fetchedAt < CACHE_TTL_MS) {
    return weatherCache.data;
  }

  try {
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=30.7867&longitude=32.2667&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Africa%2FCairo&forecast_days=6";
    const res = await fetch(url, { signal: AbortSignal.timeout(7000), next: { revalidate: 60 } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const json = (await res.json()) as {
      current: {
        temperature_2m: number;
        relative_humidity_2m: number;
        weather_code: number;
        wind_speed_10m: number;
      };
      daily: {
        time: string[];
        weather_code: number[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
      };
    };

    const forecast: WeatherDay[] = json.daily.time.map((date, idx) => {
      const code = json.daily.weather_code[idx] ?? 0;
      return {
        date,
        tempMax: Math.round(json.daily.temperature_2m_max[idx] ?? 0),
        tempMin: Math.round(json.daily.temperature_2m_min[idx] ?? 0),
        weatherCode: code,
        conditionAr: WMO_AR[code] || "مستقر",
      };
    });

    const currentCode = json.current.weather_code ?? 0;
    const data: WeatherData = {
      city: "أبو خليفة — الإسماعيلية",
      currentTemp: Math.round(json.current.temperature_2m),
      humidity: Math.round(json.current.relative_humidity_2m),
      windSpeedKmh: Math.round(json.current.wind_speed_10m),
      weatherCode: currentCode,
      conditionAr: WMO_AR[currentCode] || "مستقر",
      tempMaxToday: forecast[0]?.tempMax ?? Math.round(json.current.temperature_2m),
      tempMinToday: forecast[0]?.tempMin ?? Math.round(json.current.temperature_2m),
      forecast,
      lastUpdated: new Date().toISOString(),
      sourceName: "Open-Meteo Live Weather API",
      sourceStatus: "live",
    };

    weatherCache = { data, fetchedAt: Date.now() };
    return data;
  } catch {
    if (weatherCache) {
      return { ...weatherCache.data, sourceStatus: "cached" };
    }
    return {
      city: "أبو خليفة — الإسماعيلية",
      currentTemp: 0,
      humidity: 0,
      windSpeedKmh: 0,
      weatherCode: 0,
      conditionAr: "غير متاح حالياً",
      tempMaxToday: 0,
      tempMinToday: 0,
      forecast: [],
      lastUpdated: new Date().toISOString(),
      sourceName: "Open-Meteo Live Weather API",
      sourceStatus: "unavailable",
    };
  }
}

export async function getLiveEconomy(): Promise<EconomyData> {
  if (economyCache && Date.now() - economyCache.fetchedAt < CACHE_TTL_MS) {
    return economyCache.data;
  }

  try {
    const [fxRes, goldRes] = await Promise.all([
      fetch("https://open.er-api.com/v6/latest/USD", {
        signal: AbortSignal.timeout(7000),
        next: { revalidate: 60 },
      }),
      fetch("https://api.gold-api.com/price/XAU", {
        signal: AbortSignal.timeout(7000),
        next: { revalidate: 60 },
      }).catch(() => null),
    ]);

    if (!fxRes.ok) throw new Error("FX API failed");
    const fxJson = (await fxRes.json()) as {
      time_last_update_utc?: string;
      rates: Record<string, number>;
    };

    const usdToEgp = fxJson.rates?.EGP;
    if (!usdToEgp) throw new Error("EGP rate missing");

    const currencies: CurrencyRate[] = [
      { code: "USD", nameAr: "الدولار الأمريكي", rateInEgp: Number(usdToEgp.toFixed(2)), changePct: null },
      {
        code: "EUR",
        nameAr: "اليورو الأوروبي",
        rateInEgp: Number((usdToEgp / (fxJson.rates.EUR || 1)).toFixed(2)),
        changePct: null,
      },
      {
        code: "SAR",
        nameAr: "الريال السعودي",
        rateInEgp: Number((usdToEgp / (fxJson.rates.SAR || 1)).toFixed(2)),
        changePct: null,
      },
      {
        code: "AED",
        nameAr: "الدرهم الإماراتي",
        rateInEgp: Number((usdToEgp / (fxJson.rates.AED || 1)).toFixed(2)),
        changePct: null,
      },
      {
        code: "GBP",
        nameAr: "الجنيه الإسترليني",
        rateInEgp: Number((usdToEgp / (fxJson.rates.GBP || 1)).toFixed(2)),
        changePct: null,
      },
      {
        code: "KWD",
        nameAr: "الدينار الكويتي",
        rateInEgp: Number((usdToEgp / (fxJson.rates.KWD || 1)).toFixed(2)),
        changePct: null,
      },
    ];

    let gold: GoldPrices | null = null;
    if (goldRes && goldRes.ok) {
      const goldJson = (await goldRes.json()) as { price?: number };
      if (typeof goldJson.price === "number" && goldJson.price > 0) {
        const gram24Usd = goldJson.price / 31.1034768;
        const karat24 = gram24Usd * usdToEgp;
        const karat21 = karat24 * (21 / 24);
        const karat18 = karat24 * (18 / 24);
        const goldPound = karat21 * 8;
        gold = {
          ounceUsd: Math.round(goldJson.price),
          karat24Egp: Math.round(karat24),
          karat21Egp: Math.round(karat21),
          karat18Egp: Math.round(karat18),
          goldPoundEgp: Math.round(goldPound),
        };
      }
    }

    const prevPoints = economyCache?.data.chartPoints ?? [];
    const nowLabel = new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    const nextPoint = {
      label: nowLabel,
      usdEgp: Number(usdToEgp.toFixed(2)),
      gold21Egp: gold?.karat21Egp ?? 0,
    };

    const chartPoints = [...prevPoints.slice(-11), nextPoint];

    const data: EconomyData = {
      gold,
      currencies,
      chartPoints,
      lastUpdated: new Date().toISOString(),
      sourceName: "Open Exchange Rates & Gold-API (حساب استرشادي بسعر الصرف الرسمي)",
      sourceStatus: "live",
      note: gold
        ? "الأسعار محسوبة مباشرة من السعر العالمي للأوقية وسعر الصرف الرسمي للبنوك."
        : "أسعار العملات محدثة مباشرة؛ تعذر جلب سعر أوقية الذهب العالمي حالياً.",
    };

    economyCache = { data, fetchedAt: Date.now() };
    return data;
  } catch {
    if (economyCache) {
      return {
        ...economyCache.data,
        sourceStatus: "cached",
        note: "تعذر الاتصال بمزود البيانات اللحظي حالياً؛ يتم عرض آخر تحديث محفوظ.",
      };
    }
    return {
      gold: null,
      currencies: [],
      chartPoints: [],
      lastUpdated: null,
      sourceName: "Open Exchange Rates & Gold-API",
      sourceStatus: "unavailable",
      note: "مصدر الأسعار المباشر غير متاح حالياً. لا يتم عرض أرقام وهمية.",
    };
  }
}
