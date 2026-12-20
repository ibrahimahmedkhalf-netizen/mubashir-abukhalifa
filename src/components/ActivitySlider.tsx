"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Store } from "lucide-react";
import type { SliderItem } from "@/lib/activity-slider";

/**
 * سلايدر الأنشطة: كروت الأنشطة المسجلة بتمشي أفقيًا بسلاسة، وبتتوقف عند اللمس أو الوقوف عليها،
 * وكل كارت بيفتح صفحة النشاط.
 */
export function ActivitySlider({ items }: { items: SliderItem[] }) {
  const [paused, setPaused] = useState(false);

  if (items.length === 0) return null;

  const loop = [...items, ...items];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6" aria-label="أنشطة مسجلة على المنصة">
      <div className="flex items-center justify-between gap-3 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse" />
          <h2 className="text-sm sm:text-base font-black">أنشطة من البلد</h2>
        </div>
        <Link href="/directory" className="text-xs font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline">
          كل الأنشطة ‹
        </Link>
      </div>

      <div
        className="overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-white dark:bg-[#0D1C33] py-3 mb-panel"
        dir="ltr"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <div
          className="ak-marquee-track gap-3 px-3"
          style={paused ? { animationPlayState: "paused" } : undefined}
        >
          {loop.map((item, i) => (
            <Link
              key={`${item.id}-${i}`}
              href={`/directory/${item.id}`}
              dir="rtl"
              className="w-[210px] shrink-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0A192F] hover:border-[#D4AF37] transition-colors"
            >
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image}
                  alt={item.name}
                  loading={i < 4 ? "eager" : "lazy"}
                  className="w-full h-[118px] object-cover"
                />
              ) : (
                <div className="w-full h-[118px] flex items-center justify-center bg-gradient-to-br from-[#112A4E] to-[#0A192F]">
                  <Store className="w-8 h-8 text-[#F5D061]/70" />
                </div>
              )}
              <div className="p-2.5">
                <div className="font-extrabold text-[13px] truncate">{item.name}</div>
                <div className="flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {item.categoryName} · {item.area}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
