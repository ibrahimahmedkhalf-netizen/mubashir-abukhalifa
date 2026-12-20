import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Calendar, Eye, Megaphone, User } from "lucide-react";
import { getDataAdapter } from "@/lib/storage";
import { formatArabicDate } from "@/lib/utils";
import { ShareButtons } from "@/components/ShareButtons";
import { NewsCard } from "@/components/NewsCard";
import { ViewPing } from "@/components/ViewPing";

export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const db = await getDataAdapter().readAll();
    return db.news.map((n) => ({ id: n.id }));
  } catch {
    return [];
  }
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const db = await getDataAdapter().readAll();

  const article = db.news.find((n) => n.id === id);
  if (!article) notFound();

  const related = db.news
    .filter((n) => n.id !== article.id && n.categorySlug === article.categorySlug)
    .slice(0, 3);

  const inNewsAd = db.adRequests.find(
    (ad) => ad.status === "approved" && ad.active && ad.placement === "in_news"
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <ViewPing kind="news" id={article.id} />
      <Link
        href="/news"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى جميع الأخبار</span>
      </Link>

      <article className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="relative h-64 sm:h-96 bg-[#0A192F]">
          <img
            src={article.imageUrl || "/images/hero-abu-khalifa.svg"}
            alt={article.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 right-4 flex gap-2">
            <span className="px-3 py-1 rounded-full bg-[#0A192F]/90 text-[#F5D061] text-xs font-bold">
              {article.categoryName}
            </span>
            {article.isBreaking && (
              <span className="px-3 py-1 rounded-full bg-[#DC2626] text-white text-xs font-bold">
                خبر عاجل
              </span>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black leading-snug">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400 pb-4 border-b border-slate-100 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#D4AF37]" />
              المحرر: {article.authorName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#D4AF37]" />
              {formatArabicDate(article.publishedAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-[#D4AF37]" />
              {article.views} مشاهدة
            </span>
          </div>

          <div className="prose prose-slate dark:prose-invert max-w-none text-base sm:text-lg leading-loose whitespace-pre-line">
            {article.content}
          </div>

          {article.galleryUrls.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {article.galleryUrls.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt={`صورة ${i + 1}`}
                  className="rounded-xl h-36 w-full object-cover border border-slate-200 dark:border-slate-700"
                />
              ))}
            </div>
          )}

          {/* إعلان داخل الخبر */}
          {inNewsAd && (
            <div className="rounded-2xl bg-[#0A192F] text-white p-4 border border-[#D4AF37]/50 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Megaphone className="w-5 h-5 text-[#F5D061]" />
                <div>
                  <div className="text-xs text-[#F5D061] font-bold">إعلان ممول</div>
                  <div className="font-bold">{inNewsAd.businessName}</div>
                </div>
              </div>
              {inNewsAd.targetUrl && (
                <a
                  href={inNewsAd.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A192F] text-xs font-bold"
                >
                  زيارة
                </a>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="font-bold text-sm">شارك الخبر:</span>
            <ShareButtons title={article.title} urlPath={`/news/${article.id}`} />
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black">أخبار مشابهة</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {related.map((item) => (
              <NewsCard key={item.id} article={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
