import Link from "next/link";
import { MapPin, Newspaper, ShieldCheck, Store } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-3xl bg-[#0A192F] text-white p-8 border border-[#D4AF37]/40 space-y-3">
        <h1 className="text-3xl font-black text-[#F5D061]">من نحن — مباشر من أبو خليفة</h1>
        <p className="text-slate-200 leading-relaxed">
          «مباشر من أبو خليفة | Abu Khalifa Live» هي منصة إعلامية وخدمية وتجارية رقمية متكاملة مخصصة لخدمة أهالي مدينة أبو خليفة بمحافظة الإسماعيلية – مصر.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
          <Newspaper className="w-7 h-7 text-[#D4AF37]" />
          <h2 className="font-extrabold text-lg">أخبار موثوقة</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            تغطية مستمرة لأخبار مدينة أبو خليفة والقنطرة غرب والإسماعيلية والخدمات المحلية.
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
          <Store className="w-7 h-7 text-[#D4AF37]" />
          <h2 className="font-extrabold text-lg">دليل تجاري شامل</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            ربط أصحاب المحلات والمشروعات والعيادات والورش بأهالي المدينة عبر خريطة تفاعلية دقيقة.
          </p>
        </div>
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 space-y-2">
          <ShieldCheck className="w-7 h-7 text-[#D4AF37]" />
          <h2 className="font-extrabold text-lg">خدمات يومية</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            متابعة أسعار الذهب والدولار والطقس واستقبال شكاوى ومقترحات المواطنين بسرية واحترام.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/add-project"
          className="px-5 py-3 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm"
        >
          أضف مشروعك للدليل
        </Link>
        <Link
          href="/contact"
          className="px-5 py-3 rounded-xl bg-[#0A192F] text-white font-bold text-sm inline-flex items-center gap-1.5"
        >
          <MapPin className="w-4 h-4 text-[#F5D061]" />
          تواصل معنا
        </Link>
      </div>
    </div>
  );
}
