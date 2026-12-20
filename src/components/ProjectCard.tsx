import Link from "next/link";
import { BadgeCheck, Clock, MapPin, MessageCircle, Phone, Star } from "lucide-react";
import { Project } from "@/types";
import { isProjectOpenNow } from "@/lib/utils";

export function ProjectCard({
  project,
  rating,
}: {
  project: Project;
  rating?: { avg: number; count: number };
}) {
  const openNow = isProjectOpenNow(project.workingHours);

  return (
    <article
      className={`mb-card group rounded-2xl bg-white dark:bg-[#0D1C33] border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl overflow-hidden flex flex-col ${
        project.isFeatured
          ? "border-[#D4AF37] shadow-md shadow-[#D4AF37]/10"
          : "border-slate-200 dark:border-slate-800 shadow-sm"
      }`}
    >
      <Link href={`/directory/${project.id}`} className="relative block h-44 bg-[#0A192F] overflow-hidden">
        <img
          src={project.logoUrl || "/images/demo-directory.svg"}
          alt={project.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 right-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-[#0A192F]/90 text-[#F5D061] text-xs font-bold backdrop-blur-xs">
            {project.categoryName}
          </span>
          {project.offer && (project.offer.active ?? true) && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold">
              عرض
            </span>
          )}
          {rating && rating.count > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#0A192F] text-xs font-extrabold inline-flex items-center gap-1">
              <Star className="w-3 h-3 fill-current text-[#D4AF37]" />
              {rating.avg} ({rating.count})
            </span>
          )}
          {project.isFeatured && (
            <span className="px-2.5 py-1 rounded-full bg-[#D4AF37] text-[#0A192F] text-xs font-extrabold inline-flex items-center gap-1">
              <Star className="w-3 h-3 fill-current" />
              مميز
            </span>
          )}
        </div>
        {openNow !== null && (
          <div className="absolute bottom-3 left-3">
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                openNow
                  ? "bg-emerald-600/95 text-white"
                  : "bg-slate-800/90 text-slate-200"
              }`}
            >
              <Clock className="w-3 h-3" />
              {openNow ? "مفتوح الآن" : "مغلق الآن"}
            </span>
          </div>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/directory/${project.id}`} className="hover:text-[#D4AF37] transition-colors">
            <h3 className="font-extrabold text-base sm:text-lg leading-snug text-[#0A192F] dark:text-white line-clamp-2">
              {project.name}
            </h3>
          </Link>
          {project.isVerified && (
            <span title="مشروع موثق" className="text-sky-500 shrink-0 mt-1">
              <BadgeCheck className="w-5 h-5" />
            </span>
          )}
        </div>

        {project.description?.trim() && (
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 flex-1">
            {project.description}
          </p>
        )}

        {(project.address?.trim() || project.workingHoursText?.trim()) && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            {project.address?.trim() && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span className="line-clamp-1">{project.address}</span>
              </div>
            )}
            {project.workingHoursText?.trim() && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                <span className="line-clamp-1">{project.workingHoursText}</span>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2">
          {project.phone?.trim() && (
            <a
              href={`tel:${project.phone}`}
              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-[#0A192F] hover:bg-[#112A4E] text-white text-xs font-bold transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>اتصال</span>
            </a>
          )}
          {project.whatsapp?.trim() && (
            <a
              href={`https://wa.me/${project.whatsapp.replace(/[^0-9]/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>واتساب</span>
            </a>
          )}
          <Link
            href={`/map?focus=${project.id}`}
            className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-amber-100 dark:bg-[#D4AF37]/20 text-[#0A192F] dark:text-[#F5D061] hover:bg-[#D4AF37]/30 text-xs font-bold transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>الخريطة</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
