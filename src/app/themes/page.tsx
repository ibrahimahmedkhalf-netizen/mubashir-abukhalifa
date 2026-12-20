"use client";

import { useTheme } from "@/components/ThemeProvider";
import { Sun, Moon, Palette } from "lucide-react";

/**
 * سكشن الثيمات — الهيكل بس دلوقتي.
 * السويتشر بيغيّر متغيرات الألوان في CSS ويحفظ الاختيار في المتصفح، ومش بيلمس أي بيانات.
 * لما إبراهيم يبعت نطاق الألوان، بنضيف الباليت الجديدة في globals.css تحت [data-palette="..."]
 * ومن غير ما نلمس أي مكوّن تاني.
 */
export default function ThemesPage() {
  const { theme, setTheme } = useTheme();

  const options = [
    {
      id: "light" as const,
      label: "نهاري",
      desc: "ألوان المنصة الحالية على خلفية فاتحة",
      icon: Sun,
      swatches: ["#F8FAFC", "#FFFFFF", "#0A192F", "#D4AF37"],
    },
    {
      id: "dark" as const,
      label: "ليلي",
      desc: "ألوان المنصة الحالية على خلفية كحلية غامقة",
      icon: Moon,
      swatches: ["#060E1A", "#0D1C33", "#E2E8F0", "#F5D061"],
    },
  ];

  return (
    <section data-mb-theme="brand" className="mb-section max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center shrink-0">
          <Palette className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">الثيمات</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            اختار شكل الألوان. الاختيار بيتحفظ على جهازك، ومفيش أي تغيير في البيانات.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {options.map((opt) => {
          const active = theme === opt.id;
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              aria-pressed={active}
              className={`text-right rounded-2xl border p-5 transition-colors cursor-pointer ${
                active
                  ? "border-[#D4AF37] bg-[#D4AF37]/10"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1C33] hover:border-[#D4AF37]/60"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-extrabold">
                  <Icon className="w-5 h-5 text-[#D4AF37]" />
                  {opt.label}
                </div>
                {active && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#D4AF37] text-[#0A192F]">
                    مختار
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">{opt.desc}</p>
              <div className="flex gap-1.5 mt-3">
                {opt.swatches.map((c) => (
                  <span
                    key={c}
                    className="w-6 h-6 rounded-md border border-black/10"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-dashed border-[#D4AF37]/50 bg-[#D4AF37]/5 p-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        الهيكل جاهز لباليت ألوان جديدة: أي نطاق ألوان يوصل من إدارة المنصة بيتحط في ملف الأنماط
        تحت اسم باليت، والسويتشر بيستخدمه على طول من غير تعديل في أي صفحة.
      </div>
    </section>
  );
}
