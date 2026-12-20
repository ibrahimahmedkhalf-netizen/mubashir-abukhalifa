import { Fragment } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CloudSun,
  Coins,
  DollarSign,
  Drumstick,
  Eye,
  Flame,
  Image as ImageIcon,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  Newspaper,
  PlusCircle,
  Sparkles,
  Store,
} from "lucide-react";
import { getDataAdapter } from "@/lib/storage";
import { getLiveEconomy, getLiveWeather } from "@/lib/live-data";
import { formatArabicDate } from "@/lib/utils";
import { NewsCard } from "@/components/NewsCard";
import { ProjectCard } from "@/components/ProjectCard";
import { LazyVideoPlayer } from "@/components/LazyVideoPlayer";
import { FacebookPageWidget } from "@/components/FacebookPageWidget";
import { SocialLogo } from "@/components/SocialIcons";
import { getCurrentUser } from "@/lib/auth";
import { ActivitySlider } from "@/components/ActivitySlider";
import sliderFallback from "../../data/slider-items.json";
import { pickSliderItems } from "@/lib/activity-slider";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [db, weather, economy] = await Promise.all([
    getDataAdapter().readAll(),
    getLiveWeather(),
    getLiveEconomy(),
  ]);

  const approvedProjects = db.projects.filter((p) => p.status === "approved");
  const featuredProjects = approvedProjects.filter((p) => p.isFeatured || p.isPinned).slice(0, 4);
  const directoryProjects = approvedProjects.slice(0, 6);
  const allProjectCategories = db.categories.filter((c) => c.type === "project");
  const projectCategories = allProjectCategories.slice(0, 12);

  /* المناطق: نفس تقسيم صفحة الدليل */
  const normAr = (v: string) =>
    String(v || "")
      .toLowerCase()
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ");
  const areaOf = (p: { address?: string; name?: string }) => {
    const t = normAr((p.address || "") + " " + (p.name || ""));
    if (/ابو ?خليفه|الجبسات|الجباسات/.test(t)) return "abu";
    if (/القنطره ?غرب/.test(t)) return "qantara";
    return "villages";
  };
  const AREAS = [
    { id: "all", label: "كل المنطقة" },
    { id: "abu", label: "أبوخليفة" },
    { id: "qantara", label: "القنطرة غرب" },
    { id: "villages", label: "القرى والضواحي" },
  ];
  const countArea = (id: string) =>
    id === "all" ? approvedProjects.length : approvedProjects.filter((p) => areaOf(p) === id).length;

  /* أحدث ما اتضاف */
  /* سلايدر الأنشطة: كروت الأنشطة المسجلة بصور حقيقية */
  const computedSliderItems = pickSliderItems(approvedProjects, 14);
  /* على بيئات مفيهاش ملفات (مثل Cloudflare Workers) الاختيار بالملفات بيرجع فاضي،
     فبنستخدم قائمة مختارة ومحفوظة في data/slider-items.json بنفس الشكل. */
  const sliderItems = computedSliderItems.some((item) => item.image)
    ? computedSliderItems
    : (sliderFallback as unknown as typeof computedSliderItems);

  const latestAdded = [...approvedProjects]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  /* الأقسام الطبية والمحلات */
  const HEALTH_CATS = ["health", "labs", "pharmacy"];
  const SHOP_CATS = [
    "shops", "market", "mobiles", "elec", "cleaning", "salon", "hair", "makeup",
    "skincare", "accessories", "perfume", "textiles", "cars", "food", "build",
  ];
  const healthProjects = approvedProjects.filter((p) => HEALTH_CATS.includes(p.categorySlug)).slice(0, 6);
  const shopProjects = approvedProjects.filter((p) => SHOP_CATS.includes(p.categorySlug)).slice(0, 6);

  const legacy = (db as unknown as {
    legacy?: {
      slides?: Array<{ image?: string; title?: string; caption?: string }>;
      talents?: { items?: Array<{ id: string; name: string; talent: string; kind?: string; area?: string; about?: string; photos?: string[]; thumbs?: string[] }> };
    };
  }).legacy;
  const slides = legacy?.slides || [];
  const currentUser = await getCurrentUser();
  const ownerCookie = (await cookies()).get("ak_owner")?.value === "1";
  const isOwner = currentUser?.role === "admin" || (ownerCookie && Boolean(currentUser));
  const talents = legacy?.talents?.items || [];

  const publicNews = db.news.filter((a) => !(a as unknown as { legacyArchived?: boolean }).legacyArchived);
  const latestNews = [...publicNews]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 4);
  /* الأكثر قراءة: الأكثر مشاهدات الأول، ولو العدادات لسه صفر (بداية المنصة)
     الترتيب بيمشي على الأحدث، ومن غير ما يكرر الأخبار اللي فوق */
  const popularNews = [...publicNews]
    .sort(
      (a, b) =>
        b.views - a.views ||
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )
    .filter((n) => !latestNews.some((l) => l.id === n.id))
    .slice(0, 4);

  const now = Date.now();
  const activeBannerAds = db.adRequests.filter((ad) => {
    if (ad.status !== "approved" || !ad.active) return false;
    if (ad.startDate && new Date(ad.startDate).getTime() > now) return false;
    if (ad.endDate && new Date(ad.endDate).getTime() < now) return false;
    return true;
  });

  const resolvedPublicComplaints = db.complaints
    .filter((c) => c.consentToPublish && c.status === "resolved")
    .slice(0, 3);

  const approvedMedia = db.media.filter((m) => !m.status || m.status === "approved");

  const usdRate = economy.currencies.find((c) => c.code === "USD")?.rateInEgp;
  const overlayAlpha = Math.min(100, Math.max(0, db.settings.heroOverlayOpacity ?? 75)) / 100;

  return (
    <div className="space-y-12 pb-10">
      {/* 1. البانر الرئيسي */}
      <section className="relative bg-[#0A192F] text-white overflow-hidden border-b border-[#D4AF37]/30">
        <div
          className="absolute inset-0 bg-no-repeat bg-top bg-[length:100%_auto] lg:bg-cover lg:bg-center"
          style={{
            backgroundImage: `url(${db.settings.heroImages[0] || "/images/hero-abu-khalifa.svg"})`,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to bottom, rgba(10, 25, 47, ${(
              overlayAlpha * 0.45
            ).toFixed(2)}), rgba(10, 25, 47, ${(overlayAlpha * 0.22).toFixed(2)}) 24%, rgba(10, 25, 47, 0.88) 66%, #0A192F 100%)`,
          }}
        />

        <div className="relative w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
          <div className="flex flex-col items-center gap-7 text-center">
            {/* الترويسة: اللوجو الرسمي المفرغ + سطر الضمير + بيانات المؤسس */}
            <div className="w-full flex flex-col items-center gap-5">
              <img
                src="/images/brand/logo-official.png"
                alt="مباشر من أبوخليفة"
                className="block w-full max-w-[280px] sm:max-w-[330px] h-auto object-contain"
              />

              <div className="h-px w-[260px] max-w-full bg-gradient-to-r from-transparent via-[#F0C978] to-transparent" />

              <p className="text-[13px] sm:text-base font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.95),0_0_12px_rgba(0,0,0,0.8)]">
                كل اللي بتدور عليه في منطقتك.. بين إيديك!
              </p>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0A192F]/65 backdrop-blur-sm border border-white/25">
                <img
                  src="/images/brand/seal-dameer.png"
                  alt="مؤسسة الضمير الإعلامية"
                  className="h-6 sm:h-7 w-auto object-contain"
                />
                <span className="text-[10px] sm:text-[11px] font-bold text-white whitespace-nowrap">
                  تصدر من مؤسسة الضمير الإعلامية
                </span>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#DC2626]/70 bg-[#DC2626]/20 text-[#FFB4B4] text-[11px] font-extrabold">
                <span className="w-2 h-2 rounded-full bg-[#DC2626] animate-pulse" />
                مباشر
              </div>

              <div className="flex flex-col items-center gap-2 pt-1">
                <img
                  src="/images/brand/founder-ring-536.webp"
                  alt="إبراهيم خلف"
                  className="block w-[150px] min-[900px]:w-[176px] h-auto drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)]"
                />
                <div className="space-y-1">
                  <div className="text-[11px] sm:text-xs text-white font-bold tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.95),0_0_10px_rgba(0,0,0,0.85)]">
                    منشئ ومقدم المشروع
                  </div>
                  <div className="text-[#F5D061] font-black text-xl sm:text-2xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]">
                    إبراهيم خلف
                  </div>
                </div>
              </div>
            </div>

            <div className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F5D061] text-xs sm:text-sm font-bold">
                <MapPin className="w-4 h-4" />
                <span>مدينة أبو خليفة — القنطرة غرب — محافظة الإسماعيلية</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-tight">
                {db.settings.heroBannerTitle.includes("مباشر")
                  ? db.settings.heroBannerTitle.split("مباشر").map((part, i, arr) => (
                      <Fragment key={i}>
                        {part}
                        {i < arr.length - 1 && <span className="text-red-500">مباشر</span>}
                      </Fragment>
                    ))
                  : db.settings.heroBannerTitle}
              </h1>

              <p className="text-slate-200 text-base sm:text-lg leading-relaxed max-w-2xl">
                {db.settings.heroBannerSubtitle}
              </p>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  href="/directory"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm sm:text-base transition-colors shadow-lg"
                >
                  <Store className="w-5 h-5" />
                  <span>تصفح دليل المشروعات</span>
                </Link>
                <Link
                  href="/add-project"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-sm sm:text-base transition-colors"
                >
                  <PlusCircle className="w-5 h-5 text-[#F5D061]" />
                  <span>أضف مشروعك مجاناً</span>
                </Link>
                <Link
                  href="/map"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#112A4E]/95 hover:bg-[#16345C] text-[#F8FAFC] border border-[#D4AF37]/45 font-bold text-sm sm:text-base transition-colors"
                >
                  <MapPin className="w-5 h-5" />
                  <span>خريطة المدينة</span>
                </Link>
              </div>
            </div>

          </div>

          {/* 4 بطاقات مؤشرات حية جنباً إلى جنب في أسفل الهيرو */}
          <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {isOwner && (
              <Link
                href="/admin"
                className="rounded-2xl bg-[#D4AF37]/15 backdrop-blur-md border border-[#D4AF37]/60 p-3.5 sm:p-4 hover:border-[#D4AF37] transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs text-[#F5D061] font-bold">
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>عدد زوار المنصة</span>
                </div>
                <div className="mt-1.5 text-xl sm:text-2xl font-black text-white">
                  {Number(db.settings.visitsCount || 0).toLocaleString("ar-EG")}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">ظاهر لك وحدك</div>
              </Link>
            )}
            {/* 1. الطقس */}
            <Link
              href="/weather"
              data-mb-theme="midnight"
              className="ak-hero-card rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 sm:p-4 hover:border-[#D4AF37]/60 transition-colors flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-[#F5D061] font-bold">
                  <CloudSun className="w-4 h-4 shrink-0" />
                  <span className="truncate">طقس أبو خليفة</span>
                </div>
                <div className="mt-1.5 font-extrabold text-sm sm:text-base text-white truncate">
                  {weather.sourceStatus === "unavailable" ? "غير متاح" : weather.conditionAr}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5 truncate">
                  {weather.sourceStatus !== "unavailable"
                    ? `رطوبة ${weather.humidity}% • رياح ${weather.windSpeedKmh} كم/س`
                    : "تعذر الاتصال"}
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#F5D061] shrink-0">
                {weather.sourceStatus === "unavailable" ? "--" : `${weather.currentTemp}°`}
              </div>
            </Link>

            {/* 2. الذهب */}
            <Link
              href="/economy"
              data-mb-theme="violet-gold"
              className="ak-hero-card rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 sm:p-4 hover:border-[#D4AF37]/60 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs text-[#F5D061] font-bold">
                <Coins className="w-4 h-4 shrink-0" />
                <span>ذهب عيار 21</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-black text-white">
                {economy.gold ? `${economy.gold.karat21Egp.toLocaleString("ar-EG")} ج` : "غير متاح"}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {economy.sourceStatus === "live"
                  ? "مباشر"
                  : economy.sourceStatus === "cached"
                  ? "آخر تحديث"
                  : "غير متصل"}
              </div>
            </Link>

            {/* 3. الدولار */}
            <Link
              href="/economy"
              data-mb-theme="violet-gold"
              className="ak-hero-card rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 sm:p-4 hover:border-[#D4AF37]/60 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs text-[#F5D061] font-bold">
                <DollarSign className="w-4 h-4 shrink-0" />
                <span>الدولار (USD)</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-black text-white">
                {usdRate ? `${usdRate} ج` : "غير متاح"}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {economy.sourceStatus === "live" ? "سعر الصرف الرسمي" : "اضغط للتفاصيل"}
              </div>
            </Link>

            {/* 4. بورصة الدواجن */}
            <Link
              href="/economy#poultry"
              className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 sm:p-4 hover:border-[#D4AF37]/60 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-xs text-amber-300 font-bold">
                <Drumstick className="w-4 h-4 shrink-0" />
                <span>بورصة الدواجن</span>
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-black text-white">
                {db.settings.poultryPrices?.whiteChickenEgp?.trim()
                  ? `${db.settings.poultryPrices.whiteChickenEgp} ج`
                  : "اضغط للتفاصيل"}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5 truncate">
                {db.settings.poultryPrices?.whiteChickenEgp?.trim()
                  ? "كيلو الفراخ البيضاء"
                  : "أسعار الدواجن والبيض اليوم"}
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* سلايدر الأنشطة — بعد كروت المعلومات مباشرة */}
      <ActivitySlider items={sliderItems} />

      {/* بتدور على إيه؟ — بحث سريع */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6">
        <form action="/search" method="get" className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 shadow-sm mb-panel">
          <label htmlFor="home-q" className="block text-sm font-extrabold">بتدور على إيه؟</label>
          <div className="flex gap-2">
            <input
              id="home-q"
              type="search"
              name="q"
              placeholder="محل، دكتور، خدمة أو منتج…"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm cursor-pointer"
            >
              ابحث
            </button>
          </div>
        </form>
      </section>

      {/* 2. أحدث أخبار المدينة + الأكثر قراءة */}
      <section data-mb-theme="midnight" className="mb-section max-w-7xl mx-auto sm:px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Newspaper className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="text-2xl sm:text-3xl font-black">أحدث أخبار أبو خليفة</h2>
          </div>
          <Link
            href="/news"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline"
          >
            <span>كل الأخبار</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {latestNews.map((article) => (
              <NewsCard key={article.id} article={article} />
            ))}
          </div>

          {/* الأخبار الأكثر قراءة */}
          <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 shadow-sm h-fit mb-panel">
            <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <Flame className="w-5 h-5 text-[#DC2626]" />
              <h3 className="font-extrabold text-lg">الأخبار الأكثر قراءة</h3>
            </div>
            <div className="space-y-4">
              {popularNews.map((item, idx) => (
                <Link
                  key={item.id}
                  href={`/news/${item.id}`}
                  className="flex items-start gap-3 group"
                >
                  <span className="w-7 h-7 rounded-lg bg-[#0A192F] text-[#F5D061] font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm group-hover:text-[#D4AF37] transition-colors line-clamp-2">
                      {item.title}
                    </h4>
                    <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{item.categoryName}</span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" /> {item.views}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {/* 5. دليل مشروعات أبو خليفة + الأقسام */}
      <section data-mb-theme="lilac" className="mb-section max-w-7xl mx-auto sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Store className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="text-2xl sm:text-3xl font-black">دليل مشروعات أبو خليفة</h2>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/add-project"
              className="px-4 py-2 rounded-xl bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#0A192F] text-xs sm:text-sm font-bold"
            >
              + أضف مشروعك
            </Link>
            <Link
              href="/directory"
              className="mb-link text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline inline-flex items-center gap-1"
            >
              <span>الدليل الكامل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* شريط الأقسام */}
        <div className="flex flex-wrap gap-2">
          {projectCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/directory?category=${cat.slug}`}
              className="mb-chip px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37] text-xs sm:text-sm font-bold transition-colors shadow-xs"
            >
              {cat.name}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {directoryProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </section>

      {/* قسم متابعة صفحة أبو خليفة على فيسبوك (بحجم الهاتف) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-br from-[#0A192F] via-[#0F2442] to-[#081528] text-white border border-[#D4AF37]/40 p-4 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center shadow-xl">
          <div className="lg:col-span-6 space-y-5 text-center lg:text-right">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1877F2]/20 border border-[#1877F2]/50 text-sky-300 text-xs font-bold">
              <SocialLogo platform="facebook" className="w-4 h-4 text-[#1877F2]" />
              <span>البث المباشر لأخبار صفحة المدينة على فيسبوك</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug">
              تابع منشورات <span className="text-[#F5D061]">قرية أبو خليفة</span> أولاً بأول داخل الموقع
            </h2>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              استعرض أحدث الأخبار والصور والتنبيهات اليومية المنشورة على صفحة قرية أبو خليفة الرسمية مباشرة من شاشة الهاتف المدمجة دون مغادرة المنصة.
            </p>

            <div className="flex flex-wrap justify-center lg:justify-start gap-3 pt-1">
              <a
                href="https://www.facebook.com/qaryetabokhalifa?locale=ar_AR"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1877F2] hover:bg-blue-600 text-white font-bold text-sm transition-colors shadow"
              >
                <SocialLogo platform="facebook" className="w-4 h-4" />
                <span>زيارة الصفحة على فيسبوك</span>
              </a>
              <Link
                href="/news"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-[#F5D061] border border-[#D4AF37]/40 font-bold text-sm transition-colors"
              >
                <Newspaper className="w-4 h-4" />
                <span>أرشيف الأخبار المحلية</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <FacebookPageWidget
              pageUrl="https://www.facebook.com/qaryetabokhalifa?locale=ar_AR"
              title="قرية أبو خليفة"
            />
          </div>
        </div>
      </section>

      {/* 3. الإعلانات المحلية المعتمدة */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        {activeBannerAds.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeBannerAds.slice(0, 2).map((ad) => (
              <a
                key={ad.id}
                href={ad.targetUrl || "/directory"}
                target={ad.targetUrl?.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="rounded-3xl bg-gradient-to-l from-[#0A192F] to-[#132F57] text-white p-7 sm:p-10 border border-[#D4AF37]/60 flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-8 hover:shadow-xl transition-shadow min-h-[240px]"
              >
                <div className="flex-1 text-center sm:text-right">
                  <span className="text-[11px] px-2.5 py-1 rounded bg-[#D4AF37] text-[#0A192F] font-bold">
                    إعلان مميز
                  </span>
                  <h3 className="font-black text-2xl sm:text-3xl mt-3">{ad.businessName}</h3>
                  {ad.notes && <p className="text-sm text-slate-300 mt-2 leading-relaxed">{ad.notes}</p>}
                </div>
                {ad.bannerUrl && (
                  <img
                    src={ad.bannerUrl}
                    alt={ad.businessName}
                    className="w-full sm:w-64 h-40 sm:h-52 object-cover rounded-2xl shrink-0 border border-white/10"
                  />
                )}
              </a>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-gradient-to-l from-[#0A192F] via-[#112A4E] to-[#0A192F] text-white p-8 sm:p-10 border border-[#D4AF37]/40 flex flex-col sm:flex-row items-center justify-between gap-5 min-h-[200px]">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/20 flex items-center justify-center text-[#F5D061] shrink-0">
                <Megaphone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg sm:text-xl">
                  مساحة إعلانية محلية — أعلن لمشروعك في أبو خليفة
                </h3>
                <p className="text-sm text-slate-300 mt-1">
                  اوصل لآلاف من أهالي مدينة أبو خليفة يومياً عبر الباقات الإعلانية المميزة.
                </p>
              </div>
            </div>
            <Link
              href="/advertise"
              className="shrink-0 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm transition-colors"
            >
              اسعار الباقات الإعلانية
            </Link>
          </div>
        )}
      </section>

      {/* 4. المشروعات المميزة */}
      {featuredProjects.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-[#D4AF37]" />
              <h2 className="text-2xl sm:text-3xl font-black">المشروعات المميزة</h2>
            </div>
            <Link
              href="/directory"
              className="text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline inline-flex items-center gap-1"
            >
              <span>عرض الكل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </section>
      )}

      {/* 6. أحدث الصور والفيديوهات (صور المدينة المعتمدة فقط) */}
      <section data-mb-theme="teal" className="mb-section max-w-7xl mx-auto sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="text-2xl sm:text-3xl font-black">صور مدينة أبو خليفة</h2>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/gallery"
              className="px-4 py-2 rounded-xl bg-[#0A192F] dark:bg-[#D4AF37] text-white dark:text-[#0A192F] text-xs sm:text-sm font-bold"
            >
              + شارك صورة للمدينة
            </Link>
            <Link
              href="/gallery"
              className="mb-link text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline inline-flex items-center gap-1"
            >
              <span>كل الصور</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {approvedMedia.slice(0, 6).map((item) => (
            <div
              key={item.id}
              className="mb-panel rounded-2xl overflow-hidden bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 shadow-sm"
            >
              <div className="h-48 bg-[#0A192F]">
                {item.type === "video" ? (
                  <LazyVideoPlayer
                    url={item.url}
                    title={item.title}
                    thumbnailUrl={item.thumbnailUrl}
                    heightClass="h-48"
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="p-3.5 flex items-center justify-between">
                <span className="font-bold text-sm">{item.title}</span>
                {item.category && (
                  <span className="mb-chip text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                    {item.category}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* مواهب بلدنا */}
      {talents.length > 0 && (
        <section data-mb-theme="violet-gold" className="mb-section max-w-7xl mx-auto sm:px-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="text-2xl sm:text-3xl font-black">مواهب بلدنا</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {talents.map((t) => (
              <article
                key={t.id}
                className="mb-panel rounded-2xl overflow-hidden bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 shadow-sm"
              >
                <div className="h-56 bg-[#0A192F]">
                  <img
                    src={"/" + String((t.photos && t.photos[0]) || "").replace(/^\//, "")}
                    alt={t.name}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-base">{t.name}</h3>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-[#D4AF37]/15 text-[#8a6d1f] dark:text-[#F5D061] font-bold">
                      {t.talent}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    {t.kind && <span>{t.kind}</span>}
                    {t.area && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {t.area}
                      </span>
                    )}
                  </div>
                  {t.about && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{t.about}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 7. شكاوى ومقترحات المواطنين */}
      <section data-mb-theme="slate-rose" className="mb-section max-w-7xl mx-auto sm:px-6">
        <div className="mb-panel rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-900/30 text-[#DC2626] flex items-center justify-center shrink-0">
                <MessageSquareWarning className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black">شكاوى ومقترحات المواطنين</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  شاركنا مشكلات الخدمات أو مقترحات تطوير مدينة أبو خليفة بسرية تامة.
                </p>
              </div>
            </div>
            <Link
              href="/complaints"
              className="shrink-0 px-5 py-3 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white font-bold text-sm transition-colors text-center"
            >
              أرسل شكوى أو مقترح
            </Link>
          </div>

          {resolvedPublicComplaints.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {resolvedPublicComplaints.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800"
                >
                  <div className="text-xs font-bold text-emerald-600 mb-1">تمت المعالجة</div>
                  <h4 className="font-bold text-sm">{c.title}</h4>
                  {c.adminReply && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                      الرد: {c.adminReply}
                    </p>
                  )}
                  <div className="text-[11px] text-slate-400 mt-2">
                    {formatArabicDate(c.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===== البلوكات الناقصة من الرئيسية (اتضافت زي ما هي في الحي) ===== */}

      {/* أ. المناطق والاختصارات */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-6 h-6 text-[#D4AF37]" />
          <h2 className="text-2xl sm:text-3xl font-black">اختار منطقتك</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {AREAS.map((a) => (
            <Link
              key={a.id}
              href={a.id === "all" ? "/directory" : `/directory?area=${a.id}`}
              className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 hover:border-[#D4AF37] transition-colors text-center mb-panel"
            >
              <div className="text-2xl font-black text-[#0A192F] dark:text-[#F5D061]">{countArea(a.id)}</div>
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-1">{a.label}</div>
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {allProjectCategories.slice(0, 24).map((cat) => (
            <Link
              key={cat.id}
              href={`/directory?category=${cat.slug}`}
              className="px-3 py-1.5 rounded-full bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37] text-[11px] sm:text-xs font-bold transition-colors mb-panel"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* ب. أحدث ما اتضاف */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-6 h-6 text-[#D4AF37]" />
            <h2 className="text-2xl sm:text-3xl font-black">أحدث ما اتضاف</h2>
          </div>
          <Link href="/directory" className="text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline">
            كل الأنشطة ‹
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {latestAdded.map((project) => (
            <ProjectCard key={`latest-${project.id}`} project={project} />
          ))}
        </div>
      </section>

      {/* ج. أطباء ومعامل وصيدليات */}
      {healthProjects.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Store className="w-6 h-6 text-[#D4AF37]" />
              <h2 className="text-2xl sm:text-3xl font-black">أطباء ومعامل وصيدليات</h2>
            </div>
            <Link href="/directory?category=health" className="text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline">
              كل الصحة ‹
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {healthProjects.map((project) => (
              <ProjectCard key={`health-${project.id}`} project={project} />
            ))}
          </div>
        </section>
      )}

      {/* د. محلات وخدمات */}
      {shopProjects.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Store className="w-6 h-6 text-[#D4AF37]" />
              <h2 className="text-2xl sm:text-3xl font-black">محلات وخدمات</h2>
            </div>
            <Link href="/directory" className="text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline">
              كل المحلات ‹
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {shopProjects.map((project) => (
              <ProjectCard key={`shop-${project.id}`} project={project} />
            ))}
          </div>
        </section>
      )}

      {/* هـ. أحدث الإعلانات */}
      {activeBannerAds.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Megaphone className="w-6 h-6 text-[#D4AF37]" />
              <h2 className="text-2xl sm:text-3xl font-black">أحدث الإعلانات</h2>
            </div>
            <Link href="/advertise" className="text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline">
              أعلن معنا ‹
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeBannerAds.slice(0, 6).map((ad) => (
              <a
                key={`ad-${ad.id}`}
                href={ad.targetUrl || "/directory"}
                target={ad.targetUrl?.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="rounded-2xl overflow-hidden border border-[#D4AF37]/45 bg-gradient-to-br from-[#112A4E] to-[#060E1A] text-white"
              >
                {ad.bannerUrl && (
                  <img src={ad.bannerUrl} alt={ad.businessName} className="w-full h-40 object-cover" />
                )}
                <div className="p-4">
                  <div className="font-extrabold text-base">{ad.businessName}</div>
                  {ad.notes && <p className="text-xs text-slate-300 mt-1 line-clamp-2">{ad.notes}</p>}
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* و. جولة في المنصة */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-6 h-6 text-[#D4AF37]" />
          <h2 className="text-2xl sm:text-3xl font-black">جولة في المنصة</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { href: "/daleel", label: "دليلك التجاري" },
            { href: "/craftsmen", label: "الحرفيين والمهن" },
            { href: "/gallery", label: "صور المدينة" },
            { href: "/economy", label: "الأسعار والذهب" },
            { href: "/weather", label: "حالة الطقس" },
            { href: "/map", label: "خريطة المدينة" },
            { href: "/news", label: "الأخبار" },
            { href: "/complaints", label: "الشكاوى" },
          ].map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 text-center font-bold text-sm hover:border-[#D4AF37] transition-colors mb-panel"
            >
              {t.label}
            </Link>
          ))}
        </div>
      </section>

      {/* ز. كل الأقسام */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Store className="w-6 h-6 text-[#D4AF37]" />
          <h2 className="text-2xl sm:text-3xl font-black">كل الأقسام</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {allProjectCategories.map((cat) => (
            <Link
              key={`all-${cat.id}`}
              href={`/directory?category=${cat.slug}`}
              className="px-3 py-1.5 rounded-full bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37] text-[11px] sm:text-xs font-bold transition-colors mb-panel"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* ح. عن التطبيق */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-l from-[#0A192F] via-[#112A4E] to-[#0A192F] text-white p-6 sm:p-8 border border-[#D4AF37]/40 space-y-3">
          <h2 className="text-2xl font-black text-[#F5D061]">عن التطبيق</h2>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            «مباشر من أبوخليفة» منصة إعلامية وخدمية مجانية لمدينة أبو خليفة والقرى التابعة لها: أخبار محلية،
            دليل الأنشطة والمهن، أسعار الذهب والدولار، الطقس، وخريطة المدينة — كل ده في مكان واحد.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/about" className="px-5 py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm">
              اعرف أكتر عن المنصة
            </Link>
            <Link
              href="/terms"
              className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-sm"
            >
              شروط الاستخدام
            </Link>
          </div>
        </div>
      </section>

      {/* ط. ثبّت المنصة على موبايلك */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 mb-panel">
          <div className="text-center sm:text-right">
            <h2 className="text-xl sm:text-2xl font-black">ثبّت المنصة على موبايلك</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              أيقونة على الشاشة، وبتفتح أسرع، ومفيش حاجة تنزّلها من المتجر.
            </p>
          </div>
          <Link
            href="/install"
            className="shrink-0 px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm"
          >
            طريقة التثبيت
          </Link>
        </div>
      </section>
    </div>
  );
}
