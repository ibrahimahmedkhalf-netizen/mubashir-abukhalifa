import { CloudSun, Droplets, Wind, Thermometer, Calendar, RefreshCw } from "lucide-react";
import { getLiveWeather } from "@/lib/live-data";
import { formatArabicDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WeatherPage() {
  const weather = await getLiveWeather();

  return (
    <section data-mb-theme="midnight" className="mb-section max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2.5">
            <CloudSun className="w-7 h-7 text-[#D4AF37]" />
            <span>حالة الطقس في {weather.city}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            المصدر: {weather.sourceName}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 text-xs font-bold">
          <RefreshCw className="w-4 h-4 text-[#D4AF37]" />
          <span>آخر تحديث: {formatArabicDate(weather.lastUpdated)}</span>
        </div>
      </div>

      {weather.sourceStatus === "unavailable" ? (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-8 text-center text-slate-500">
          تعذر الاتصال بخدمة الطقس حالياً. يرجى المحاولة لاحقاً.
        </div>
      ) : (
        <>
          <div className="rounded-3xl bg-gradient-to-br from-[#0A192F] to-[#143360] text-white p-6 sm:p-8 border border-[#D4AF37]/40 grid grid-cols-1 md:grid-cols-2 gap-6 items-center shadow-lg">
            <div className="space-y-2">
              <div className="text-sm text-[#F5D061] font-bold">الطقس الآن في أبو خليفة</div>
              <div className="text-5xl sm:text-6xl font-black">{weather.currentTemp}°C</div>
              <div className="text-xl font-bold">{weather.conditionAr}</div>
              <div className="text-sm text-slate-300">
                العظمى: {weather.tempMaxToday}° • الصغرى: {weather.tempMinToday}°
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-white/10 p-4 text-center">
                <Droplets className="w-6 h-6 text-sky-300 mx-auto mb-1" />
                <div className="text-xs text-slate-300">الرطوبة</div>
                <div className="font-extrabold text-lg">{weather.humidity}%</div>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 text-center">
                <Wind className="w-6 h-6 text-emerald-300 mx-auto mb-1" />
                <div className="text-xs text-slate-300">سرعة الرياح</div>
                <div className="font-extrabold text-lg">{weather.windSpeedKmh} كم/س</div>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 text-center">
                <Thermometer className="w-6 h-6 text-[#F5D061] mx-auto mb-1" />
                <div className="text-xs text-slate-300">العظمى</div>
                <div className="font-extrabold text-lg">{weather.tempMaxToday}°</div>
              </div>
            </div>
          </div>

          <section className="space-y-4">
            <h2 className="text-xl font-extrabold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#D4AF37]" />
              <span>توقعات الأيام القادمة</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {weather.forecast.map((day) => (
                <div
                  key={day.date}
                  className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 text-center space-y-2"
                >
                  <div className="text-xs font-bold text-[#D4AF37]">{day.date}</div>
                  <div className="font-bold text-sm">{day.conditionAr}</div>
                  <div className="text-sm font-extrabold">
                    <span>{day.tempMax}°</span>{" "}
                    <span className="text-slate-400 font-normal">/ {day.tempMin}°</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </section>
  );
}
