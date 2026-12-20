"use client";

import { useState } from "react";
import Link from "next/link";
import { Play, ArrowLeft, CheckCircle2 } from "lucide-react";

const STEPS = [
  { t: "افتح «سجّل نشاطك»", d: "من الرئيسية أو من الشريط السفلي." },
  { t: "اختار القسم والتخصص", d: "بتاع نشاطك." },
  { t: "اكتب اسم النشاط والمسؤول", d: "وأرقام التواصل (وفيه رقم واتساب لو حبيت)." },
  { t: "حدّد العنوان والمواعيد", d: "وارفع صور النشاط." },
];

const DOES = [
  { t: "دليل كامل للمنطقة", d: "أقسام فيها محلات وخدمات وأطباء وعيادات وصيدليات ومصانع ومؤسسات." },
  { t: "بيانات كل نشاط", d: "العنوان، المواعيد، أرقام التواصل، والصور — مكتوبة بمعرفة صاحب النشاط نفسه." },
  { t: "بحث سريع", d: "تكتب اللي بتدور عليه وتلاقيه على طول، من غير وسيط." },
  { t: "أرقام الطوارئ", d: "في مكان واحد جوه المنصة." },
  { t: "الأخبار", d: "من صفحة القرية على فيسبوك." },
];

export default function VideoPage() {
  const [play, setPlay] = useState(false);

  return (
    <section data-mb-theme="brand" className="mb-section max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
            <Play className="w-5 h-5" />
          </span>
          <h1 className="text-2xl sm:text-3xl font-black">فيديو تعريفي</h1>
        </div>
        <Link href="/" className="inline-flex items-center gap-1 text-sm font-bold text-[#F5D061] hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>رجوع للرئيسية</span>
        </Link>
      </div>

      <div className="rounded-2xl overflow-hidden border border-[#D4AF37]/40 bg-[#060E1A]">
        {play ? (
          <video
            src="/assets/video/mubashir-promo-16x9.mp4"
            poster="/assets/video/mubashir-promo-poster.webp"
            controls
            autoPlay
            playsInline
            className="w-full aspect-video"
          />
        ) : (
          <button type="button" onClick={() => setPlay(true)} className="relative block w-full group" aria-label="تشغيل الفيديو التعريفي">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/video/mubashir-promo-poster.webp" alt="فيديو تعريفي بمنصة مباشر من أبوخليفة" className="w-full aspect-video object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/40 transition-colors">
              <span className="w-16 h-16 rounded-full bg-[#D4AF37] text-[#0A192F] flex items-center justify-center shadow-xl">
                <Play className="w-7 h-7 fill-current" />
              </span>
            </span>
          </button>
        )}
      </div>
      <p className="text-xs text-slate-400">الفيديو مش بيتحمّل غير لما تدوس تشغيل — عشان الصفحة تفتح بسرعة على أي نت.</p>

      <div className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-black">المنصة بتعمل إيه</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DOES.map((x) => (
            <div key={x.t} className="rounded-2xl bg-[#112A4E] border border-[#1E3A5F] p-4">
              <div className="font-extrabold text-sm mb-1">{x.t}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{x.d}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl sm:text-2xl font-black">إزاي تسجّل نشاطك</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STEPS.map((s) => (
            <div key={s.t} className="flex items-start gap-2.5 rounded-2xl bg-[#112A4E] border border-[#1E3A5F] p-4">
              <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-sm">{s.t}</div>
                <p className="text-xs text-slate-400 mt-1">{s.d}</p>
              </div>
            </div>
          ))}
        </div>
        <Link href="/add-project" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm">
          افتح صفحة التسجيل
        </Link>
      </div>
    </section>
  );
}
