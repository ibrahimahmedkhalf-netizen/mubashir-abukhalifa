"use client";

import dynamic from "next/dynamic";

export const DynamicMap = dynamic(() => import("@/components/InteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[420px] rounded-2xl bg-slate-200 dark:bg-slate-800 animate-pulse flex items-center justify-center text-sm font-bold text-slate-500">
      جاري تحميل الخريطة التفاعلية لمدينة أبو خليفة...
    </div>
  ),
});
