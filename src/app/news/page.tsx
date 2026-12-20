import Link from "next/link";
import { Newspaper, Search } from "lucide-react";
import { getDataAdapter } from "@/lib/storage";
import { NewsCard } from "@/components/NewsCard";

export const dynamic = "force-dynamic";

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; breaking?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const activeCategory = params.category || "all";
  const q = (params.q || "").trim().toLowerCase();
  const breakingOnly = params.breaking === "true";
  const showArchive = params.tab === "archive";

  const db = await getDataAdapter().readAll();
  const newsCategories = db.categories.filter((c) => c.type === "news");

  let articles = db.news
    .filter(
      (a) => Boolean((a as unknown as { legacyArchived?: boolean }).legacyArchived) === showArchive
    )
    .sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

  if (activeCategory !== "all") {
    articles = articles.filter((a) => a.categorySlug === activeCategory);
  }
  if (breakingOnly) {
    articles = articles.filter((a) => a.isBreaking);
  }
  if (q) {
    articles = articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q)
    );
  }

  return (
    <section data-mb-theme="midnight" className="mb-section max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
            <Newspaper className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black">أخبار أبو خليفة والإسماعيلية</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              تغطية شاملة لأخبار المدينة والقنطرة غرب والخدمات والطوارئ
            </p>
          </div>
        </div>

        <form method="GET" className="flex items-center gap-2 w-full md:w-80">
          {activeCategory !== "all" && (
            <input type="hidden" name="category" value={activeCategory} />
          )}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={params.q || ""}
              placeholder="ابحث في الأخبار..."
              className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-[#0A192F] text-white text-sm font-bold cursor-pointer"
          >
            بحث
          </button>
        </form>
      </div>

      {/* الأقسام */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/news"
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeCategory === "all" && !breakingOnly
              ? "bg-[#0A192F] text-[#F5D061]"
              : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
          }`}
        >
          جميع الأخبار
        </Link>
        <Link
          href="/news?breaking=true"
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            breakingOnly
              ? "bg-[#DC2626] text-white"
              : "bg-red-50 dark:bg-red-950/40 text-[#DC2626] border border-red-200 dark:border-red-900"
          }`}
        >
          الأخبار العاجلة
        </Link>
        <Link
          href="/news?tab=archive"
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            showArchive
              ? "bg-[#0A192F] text-[#F5D061]"
              : "bg-white dark:bg-[#0D1C33] border border-dashed border-[#D4AF37]"
          }`}
        >
          أرشيف الأخبار
        </Link>
        {newsCategories.map((cat) => (
          <Link
            key={cat.id}
            href={`/news?category=${cat.slug}`}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              activeCategory === cat.slug
                ? "bg-[#D4AF37] text-[#0A192F]"
                : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {articles.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-10 text-center text-slate-500">
          لا توجد أخبار مطابقة لبحثك حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((article) => (
            <NewsCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </section>
  );
}
