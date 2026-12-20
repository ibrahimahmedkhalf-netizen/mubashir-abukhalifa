import { Fragment } from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, Code2, ExternalLink } from "lucide-react";
import { SiteSettings } from "@/types";
import { SocialLogo, SocialPlatform } from "@/components/SocialIcons";
import { InstallAppFooterButton } from "@/components/InstallAppFooterButton";

export function Footer({ settings }: { settings: SiteSettings }) {
  const allSocials: { key: SocialPlatform; label: string; url: string; cls: string }[] = [
    { key: "facebook", label: "Facebook", url: settings.socialLinks.facebook, cls: "hover:bg-[#1877F2] hover:text-white" },
    { key: "instagram", label: "Instagram", url: settings.socialLinks.instagram, cls: "hover:bg-[#E4405F] hover:text-white" },
    { key: "tiktok", label: "TikTok", url: settings.socialLinks.tiktok, cls: "hover:bg-black hover:text-white" },
    { key: "youtube", label: "YouTube", url: settings.socialLinks.youtube, cls: "hover:bg-[#FF0000] hover:text-white" },
    { key: "whatsapp", label: "WhatsApp", url: settings.socialLinks.whatsapp, cls: "hover:bg-[#25D366] hover:text-white" },
    { key: "telegram", label: "Telegram", url: settings.socialLinks.telegram, cls: "hover:bg-[#26A5E4] hover:text-white" },
  ];
  const socials = allSocials.filter((s) => Boolean(s.url && s.url.trim()));

  /* بعض الروابط بتتخزن كأرقام أو من غير https (زي واتساب) — نصلّحها قبل العرض
     عشان ما تتحولش لمسار داخلي وترجع 404 */
  const socialHref = (key: string, raw: string) => {
    const u = (raw || "").trim();
    if (!u) return u;
    if (/^https?:\/\//i.test(u)) return u;
    if (key === "whatsapp") return "https://wa.me/" + u.replace(/[^0-9]/g, "");
    return "https://" + u.replace(/^\/+/, "");
  };

  return (
    <footer data-mb-theme="brand" className="border-t mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-center sm:text-right">
        <div>
          <div className="flex items-center justify-center sm:justify-start gap-2.5 mb-4">
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.siteName}
                className="w-10 h-10 rounded-xl object-cover border border-[#D4AF37]"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#112A4E] border border-[#D4AF37] flex items-center justify-center text-[#F5D061] font-extrabold">
                {settings.logoShortText || "أخ"}
              </div>
            )}
            <div>
              <h3 className="font-extrabold text-white text-lg">
                {settings.siteName.includes("مباشر")
                  ? settings.siteName.split("مباشر").map((part, i, arr) => (
                      <Fragment key={i}>
                        {part}
                        {i < arr.length - 1 && <span className="text-red-500">مباشر</span>}
                      </Fragment>
                    ))
                  : settings.siteName}
              </h3>
              <p className="text-xs text-[#F5D061]">Abu Khalifa Live</p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-slate-400">
            {settings.siteTagline} — المنصة الإخبارية والخدمية والتجارية الأولى لخدمة أهالي مدينة أبو خليفة بمحافظة الإسماعيلية.
          </p>
          <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-2">
            {socials.map((s) => (
              <a
                key={s.key}
                href={socialHref(s.key, s.url)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                title={s.label}
                className={`w-9 h-9 rounded-xl bg-white/10 text-slate-200 flex items-center justify-center transition-colors border border-white/10 ${s.cls}`}
              >
                <SocialLogo platform={s.key} className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-bold text-white mb-4 border-b border-[#D4AF37]/30 pb-2">
            أقسام المنصة
          </h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/news" className="hover:text-[#F5D061] transition-colors">جميع الأخبار</Link></li>
            <li><Link href="/directory" className="hover:text-[#F5D061] transition-colors">دليل المشروعات والمحلات</Link></li>
            <li><Link href="/map" className="hover:text-[#F5D061] transition-colors">خريطة مشروعات المدينة</Link></li>
            <li><Link href="/gallery" className="hover:text-[#F5D061] transition-colors">صور مدينة أبو خليفة</Link></li>
            <li><Link href="/economy" className="hover:text-[#F5D061] transition-colors">أسعار الذهب والدولار</Link></li>
            <li><Link href="/weather" className="hover:text-[#F5D061] transition-colors">حالة الطقس في أبو خليفة</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white mb-4 border-b border-[#D4AF37]/30 pb-2">
            الخدمات والمعلومات
          </h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/add-project" className="hover:text-[#F5D061] transition-colors">أضف مشروعك للدليل</Link></li>
            <li><Link href="/plans" className="hover:text-[#F5D061] transition-colors">باقات الاشتراك</Link></li>
            <li><Link href="/advertise" className="hover:text-[#F5D061] transition-colors">أعلن معنا</Link></li>
            <li><Link href="/complaints" className="hover:text-[#F5D061] transition-colors">الشكاوى والمقترحات</Link></li>
            <li><Link href="/about" className="hover:text-[#F5D061] transition-colors">من نحن</Link></li>
            <li><Link href="/privacy" className="hover:text-[#F5D061] transition-colors">سياسة الخصوصية</Link></li>
            <li><Link href="/terms" className="hover:text-[#F5D061] transition-colors">شروط الاستخدام</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-bold text-white mb-4 border-b border-[#D4AF37]/30 pb-2">
            تواصل معنا والتطبيق
          </h4>
          <div className="space-y-2.5 text-sm text-slate-400">
            {settings.address?.trim() && (
              <div className="flex items-start justify-center sm:justify-start gap-2">
                <MapPin className="w-4 h-4 text-[#F5D061] shrink-0 mt-1" />
                <span>{settings.address}</span>
              </div>
            )}
            {settings.contactPhone?.trim() && (
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <Phone className="w-4 h-4 text-[#F5D061] shrink-0" />
                <span dir="ltr">{settings.contactPhone}</span>
              </div>
            )}
            {settings.contactEmail?.trim() && (
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <Mail className="w-4 h-4 text-[#F5D061] shrink-0" />
                <span>{settings.contactEmail}</span>
              </div>
            )}
          </div>

          <InstallAppFooterButton />
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 text-center space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
          <Link
            href="/themes"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-300 font-bold"
          >
            الثيمات
          </Link>
          <Link
            href="/assistant"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-300 font-bold"
          >
            المساعد الذكي
          </Link>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-300 font-bold"
          >
            استوديو التصميم
          </Link>
        </div>
        {/* مؤسسة الضمير الإعلامية — زي المنصة القديمة، في الفوتر عشان يبان في كل الصفحات */}
        <div className="flex flex-col items-center gap-2 pt-1">
          <img
            src="/images/brand/dameer-plate.webp"
            alt="مؤسسة الضمير الإعلامية"
            className="h-10 sm:h-12 w-auto object-contain rounded-md"
          />
          <span className="text-[11px] sm:text-xs font-extrabold text-[#F5D061]">
            تصدر من مؤسسة الضمير الإعلامية
          </span>
        </div>

        <div className="text-xs text-slate-500">
          جميع الحقوق محفوظة © {new Date().getFullYear()} منصة «مباشر من أبو خليفة | Abu Khalifa Live» — محافظة الإسماعيلية، مصر.
        </div>
        <div>
          <a
            href="https://abdelrahman-abo-omar.vercel.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 hover:border-[#D4AF37]/60 text-xs transition-all"
          >
            <Code2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span className="text-slate-400">تصميم وتطوير</span>
            <span className="font-extrabold text-white">عبدالرحمن أبو عمر</span>
            <span className="text-white/25">|</span>
            <span className="inline-flex items-center gap-1 font-bold text-[#D4AF37]">
              <span>معرض الأعمال</span>
              <ExternalLink className="w-3 h-3" />
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
