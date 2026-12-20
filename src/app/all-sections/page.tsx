import Link from "next/link";
import { Newspaper, Store, MapPin, Image as ImageIcon, Coins, CloudSun, MessageSquareWarning, CreditCard, Info, Smartphone, Play, Palette, Sparkles, Wrench, Search, PlusCircle } from "lucide-react";

const SECTIONS = [
  { href: "/news", label: "الأخبار", icon: Newspaper },
  { href: "/directory", label: "دليل المشروعات", icon: Store },
  { href: "/map", label: "خريطة المدينة", icon: MapPin },
  { href: "/gallery", label: "صور المدينة", icon: ImageIcon },
  { href: "/economy", label: "الذهب والدولار", icon: Coins },
  { href: "/weather", label: "حالة الطقس", icon: CloudSun },
  { href: "/daleel", label: "الدليل الكامل", icon: Search },
  { href: "/craftsmen", label: "الحرفيين والمهن الحرة", icon: Wrench },
  { href: "/complaints", label: "الشكاوى والمقترحات", icon: MessageSquareWarning },
  { href: "/plans", label: "الباقات والاشتراكات", icon: CreditCard },
  { href: "/assistant", label: "المساعد الذكي", icon: Sparkles },
  { href: "/video", label: "الفيديو التعريفي", icon: Play },
  { href: "/themes", label: "الثيمات", icon: Palette },
  { href: "/install", label: "تثبيت التطبيق", icon: Smartphone },
  { href: "/about", label: "عن المنصة", icon: Info },
  { href: "/add-project", label: "أضف مشروعك", icon: PlusCircle },
];

export default function AllSectionsPage() {
  return (
    <section data-mb-theme="brand" className="mb-section max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-black">كل الأقسام</h1>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.href} href={s.href} className="rounded-2xl bg-[#112A4E] border border-[#1E3A5F] hover:border-[#D4AF37]/60 p-4 flex flex-col items-center gap-2 text-center transition-colors">
              <Icon className="w-6 h-6 text-[#F5D061]" />
              <span className="text-sm font-extrabold">{s.label}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
