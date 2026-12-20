import { Coins, DollarSign, Drumstick, RefreshCw, AlertCircle } from "lucide-react";
import { getLiveEconomy } from "@/lib/live-data";
import { getDataAdapter } from "@/lib/storage";
import { formatArabicDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EconomyPage() {
  const [economy, db] = await Promise.all([getLiveEconomy(), getDataAdapter().readAll()]);
  const poultry = db.settings.poultryPrices;

  const points = economy.chartPoints;
  const maxUsd = Math.max(...points.map((p) => p.usdEgp), 1);
  const minUsd = Math.min(...points.map((p) => p.usdEgp), maxUsd);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2.5">
            <Coins className="w-7 h-7 text-[#D4AF37]" />
            <span>أسعار الذهب والدولار والعملات</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            المصدر: {economy.sourceName}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800">
          <RefreshCw className="w-4 h-4 text-[#D4AF37]" />
          <span>
            {economy.lastUpdated
              ? `آخر تحديث: ${formatArabicDate(economy.lastUpdated)}`
              : "لم يتم جلب تحديث بعد"}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full ${
              economy.sourceStatus === "live"
                ? "bg-emerald-100 text-emerald-700"
                : economy.sourceStatus === "cached"
                ? "bg-amber-100 text-amber-800"
                : "bg-red-100 text-red-700"
            }`}
          >
            {economy.sourceStatus === "live"
              ? "مباشر"
              : economy.sourceStatus === "cached"
              ? "مخزن مؤقتاً"
              : "غير متصل"}
          </span>
        </div>
      </div>

      {economy.note && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 flex items-center gap-3 text-sm text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{economy.note}</span>
        </div>
      )}

      {/* أسعار الذهب */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <Coins className="w-5 h-5 text-[#D4AF37]" />
          <span>أسعار الذهب اليوم في مصر (استرشادي بدون مصنعية)</span>
        </h2>

        {economy.gold ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "ذهب عيار 24", value: economy.gold.karat24Egp, sub: "الأنقى (999)" },
              { label: "ذهب عيار 21", value: economy.gold.karat21Egp, sub: "الأكثر تداولاً", highlight: true },
              { label: "ذهب عيار 18", value: economy.gold.karat18Egp, sub: "المشغولات الحديثة" },
              { label: "الجنيه الذهب (8 جم)", value: economy.gold.goldPoundEgp, sub: `الأوقية عالمياً: $${economy.gold.ounceUsd}` },
            ].map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl p-5 border ${
                  item.highlight
                    ? "bg-[#0A192F] text-white border-[#D4AF37] shadow-lg"
                    : "bg-white dark:bg-[#0D1C33] border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className={`text-sm font-bold ${item.highlight ? "text-[#F5D061]" : "text-slate-500 dark:text-slate-400"}`}>
                  {item.label}
                </div>
                <div className="text-2xl sm:text-3xl font-black mt-2">
                  {item.value.toLocaleString("ar-EG")} <span className="text-sm font-bold">ج.م</span>
                </div>
                <div className={`text-xs mt-1 ${item.highlight ? "text-slate-300" : "text-slate-400"}`}>
                  {item.sub}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 text-center text-slate-500">
            أسعار الذهب غير متاحة حالياً من المزود الخارجي.
          </div>
        )}
      </section>

      {/* أسعار العملات */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-500" />
          <span>أسعار العملات مقابل الجنيه المصري</span>
        </h2>

        {economy.currencies.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {economy.currencies.map((cur) => (
              <div
                key={cur.code}
                className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between"
              >
                <div>
                  <div className="font-extrabold text-base">{cur.nameAr}</div>
                  <div className="text-xs text-slate-400 font-mono">{cur.code} / EGP</div>
                </div>
                <div className="text-2xl font-black text-[#0A192F] dark:text-[#F5D061]">
                  {cur.rateInEgp.toFixed(2)} <span className="text-xs font-bold">ج.م</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 text-center text-slate-500">
            أسعار العملات غير متاحة حالياً.
          </div>
        )}
      </section>

      {/* بورصة الدواجن */}
      <section id="poultry" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <Drumstick className="w-5 h-5 text-amber-500" />
            <span>بورصة الدواجن والبيض اليوم</span>
          </h2>
          {poultry?.updatedAt && (
            <span className="text-xs text-slate-400">
              آخر تحديث: {formatArabicDate(poultry.updatedAt)}
            </span>
          )}
        </div>

        {poultry &&
        (poultry.whiteChickenEgp ||
          poultry.sassoChickenEgp ||
          poultry.baladiChickenEgp ||
          poultry.eggsCartonEgp) ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {poultry.whiteChickenEgp?.trim() && (
              <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs text-slate-500 font-bold">الفراخ البيضاء (الكيلو)</div>
                <div className="text-2xl font-black mt-2 text-[#0A192F] dark:text-[#F5D061]">
                  {poultry.whiteChickenEgp} <span className="text-xs font-bold">ج.م</span>
                </div>
              </div>
            )}
            {poultry.sassoChickenEgp?.trim() && (
              <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs text-slate-500 font-bold">الفراخ الساسو (الكيلو)</div>
                <div className="text-2xl font-black mt-2 text-[#0A192F] dark:text-[#F5D061]">
                  {poultry.sassoChickenEgp} <span className="text-xs font-bold">ج.م</span>
                </div>
              </div>
            )}
            {poultry.baladiChickenEgp?.trim() && (
              <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs text-slate-500 font-bold">الفراخ البلدي (الكيلو)</div>
                <div className="text-2xl font-black mt-2 text-[#0A192F] dark:text-[#F5D061]">
                  {poultry.baladiChickenEgp} <span className="text-xs font-bold">ج.م</span>
                </div>
              </div>
            )}
            {poultry.eggsCartonEgp?.trim() && (
              <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5">
                <div className="text-xs text-slate-500 font-bold">كرتونة البيض</div>
                <div className="text-2xl font-black mt-2 text-[#0A192F] dark:text-[#F5D061]">
                  {poultry.eggsCartonEgp} <span className="text-xs font-bold">ج.م</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 text-center text-slate-500 text-sm">
            لم يتم تسجيل أسعار بورصة الدواجن اليوم من قِبل الإدارة بعد.
          </div>
        )}
      </section>

      {/* رسم بياني لتغير الأسعار المرصودة */}
      {points.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="font-extrabold text-lg">سجل رصد سعر الدولار في الجلسة الحالية</h3>
          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 600 160" className="w-full min-w-[360px] h-40">
              <polyline
                fill="none"
                stroke="#D4AF37"
                strokeWidth="3"
                points={points
                  .map((p, idx) => {
                    const x = points.length === 1 ? 300 : (idx / (points.length - 1)) * 560 + 20;
                    const range = maxUsd - minUsd || 1;
                    const y = 130 - ((p.usdEgp - minUsd) / range) * 90;
                    return `${x},${y}`;
                  })
                  .join(" ")}
              />
              {points.map((p, idx) => {
                const x = points.length === 1 ? 300 : (idx / (points.length - 1)) * 560 + 20;
                const range = maxUsd - minUsd || 1;
                const y = 130 - ((p.usdEgp - minUsd) / range) * 90;
                return (
                  <g key={idx}>
                    <circle cx={x} cy={y} r="5" fill="#0A192F" stroke="#D4AF37" strokeWidth="2" />
                    <text x={x} y="152" textAnchor="middle" fontSize="10" fill="currentColor">
                      {p.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      )}
    </div>
  );
}
