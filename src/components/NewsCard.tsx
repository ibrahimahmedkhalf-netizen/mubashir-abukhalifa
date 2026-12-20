import Link from "next/link";
import { Calendar, Eye } from "lucide-react";
import { NewsArticle } from "@/types";
import { formatArabicDate } from "@/lib/utils";

export function NewsCard({ article }: { article: NewsArticle }) {
  return (
    <article className="mb-card group rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col">
      <Link href={`/news/${article.id}`} className="relative block h-48 bg-[#0A192F] overflow-hidden">
        <img
          src={article.imageUrl || "/images/hero-abu-khalifa.svg"}
          alt={article.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 right-3 flex gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-[#0A192F]/90 text-[#F5D061] text-xs font-bold">
            {article.categoryName}
          </span>
          {article.isBreaking && (
            <span className="px-2.5 py-1 rounded-full bg-[#DC2626] text-white text-xs font-bold">
              عاجل
            </span>
          )}
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <Link href={`/news/${article.id}`}>
          <h3 className="font-extrabold text-base sm:text-lg text-[#0A192F] dark:text-white group-hover:text-[#D4AF37] transition-colors line-clamp-2">
            {article.title}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 flex-1">
          {article.summary}
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
            {formatArabicDate(article.publishedAt)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
            {article.views}
          </span>
        </div>
      </div>
    </article>
  );
}
