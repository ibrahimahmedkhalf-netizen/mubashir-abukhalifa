import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Eye,
  Globe,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Star,
} from "lucide-react";
import { getDataAdapter } from "@/lib/storage";
import { recordProjectView } from "@/lib/analytics";
import { getCurrentUser, hasPermission } from "@/lib/auth";
import { isProjectOpenNow } from "@/lib/utils";
import { DynamicMap } from "@/components/MapLoader";
import { ProjectReviews } from "@/components/ProjectReviews";
import { ShareButtons } from "@/components/ShareButtons";
import { SocialLogo } from "@/components/SocialIcons";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const db = await getDataAdapter().readAll();
  const project = db.projects.find((p) => p.id === id);
  if (!project) notFound();

  const canViewUnapproved =
    project.ownerId === user?.id || hasPermission(user, "manage_projects");
  if (project.status !== "approved" && !canViewUnapproved) {
    notFound();
  }

  if (project.status === "approved") {
    await recordProjectView(id);
  }

  const openNow = isProjectOpenNow(project.workingHours);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Link
        href="/directory"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A192F] dark:text-[#F5D061] hover:underline"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى دليل المشروعات</span>
      </Link>

      {project.status !== "approved" && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-4 text-sm font-bold text-amber-900 dark:text-amber-200">
          تنبيه: هذا المشروع حالته الحالية ({project.status}) ولا يظهر للعامة حتى تتم الموافقة عليه من الإدارة.
        </div>
      )}

      <div className="rounded-3xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="relative h-60 sm:h-80 bg-[#0A192F]">
          <img
            src={project.logoUrl || "/images/demo-directory.svg"}
            alt={project.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 right-4 flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full bg-[#0A192F]/90 text-[#F5D061] text-xs font-bold">
              {project.categoryName}
            </span>
            {project.isFeatured && (
              <span className="px-3 py-1 rounded-full bg-[#D4AF37] text-[#0A192F] text-xs font-extrabold inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-current" /> مميز
              </span>
            )}
            {openNow !== null && (
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  openNow ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-200"
                }`}
              >
                {openNow ? "مفتوح الآن" : "مغلق الآن"}
              </span>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black">{project.name}</h1>
                {project.isVerified && (
                  <span
                    title="مشروع موثق"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-300 text-xs font-bold"
                  >
                    <BadgeCheck className="w-4 h-4" />
                    مشروع موثق
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" /> {project.views} مشاهدة
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-extrabold text-lg">نبذة عن المشروع</h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {project.description}
              </p>
            </div>

            {project.notes && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 text-sm">
                <strong className="block mb-1">معلومات إضافية:</strong>
                {project.notes}
              </div>
            )}

            {project.galleryUrls.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-extrabold text-lg">صور المكان من الداخل ({project.galleryUrls.length})</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {project.galleryUrls.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-[#D4AF37] transition-colors"
                    >
                      <img
                        src={url}
                        alt={`${project.name} ${idx + 1}`}
                        loading="lazy"
                        className="h-36 w-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="font-bold text-sm">شارك المشروع:</span>
              <ShareButtons title={project.name} urlPath={`/directory/${project.id}`} />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <h3 className="font-extrabold text-base border-b border-slate-200 dark:border-slate-800 pb-2">
                بيانات التواصل وساعات العمل
              </h3>

              <div className="space-y-3 text-sm">
                {project.address?.trim() && (
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-1" />
                    <span>{project.address}</span>
                  </div>
                )}
                {project.phone?.trim() && (
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span dir="ltr">{project.phone}</span>
                  </div>
                )}
                {project.workingHoursText?.trim() && (
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>{project.workingHoursText}</span>
                  </div>
                )}
              </div>

              {(project.phone?.trim() || project.whatsapp?.trim()) && (
                <div className="flex gap-2.5 pt-2">
                  {project.phone?.trim() && (
                    <a
                      href={`tel:${project.phone}`}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0A192F] text-white font-bold text-sm hover:opacity-90"
                    >
                      <Phone className="w-4 h-4" />
                      <span>اتصال مباشر</span>
                    </a>
                  )}
                  {project.whatsapp?.trim() && (
                    <a
                      href={`https://wa.me/${project.whatsapp.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>واتساب</span>
                    </a>
                  )}
                </div>
              )}

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${project.lat},${project.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm hover:bg-[#F5D061]"
              >
                <Navigation className="w-4 h-4" />
                <span>الاتجاهات عبر خرائط جوجل</span>
              </a>

              <div className="flex flex-wrap gap-2 pt-2">
                {project.facebookUrl && (
                  <a
                    href={project.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    title="Facebook"
                    className="w-9 h-9 rounded-xl bg-[#1877F2] text-white flex items-center justify-center hover:opacity-90"
                  >
                    <SocialLogo platform="facebook" className="w-4 h-4" />
                  </a>
                )}
                {project.instagramUrl && (
                  <a
                    href={project.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    title="Instagram"
                    className="w-9 h-9 rounded-xl bg-[#E4405F] text-white flex items-center justify-center hover:opacity-90"
                  >
                    <SocialLogo platform="instagram" className="w-4 h-4" />
                  </a>
                )}
                {project.tiktokUrl && (
                  <a
                    href={project.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    title="TikTok"
                    className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center hover:opacity-90"
                  >
                    <SocialLogo platform="tiktok" className="w-4 h-4" />
                  </a>
                )}
                {project.websiteUrl && (
                  <a
                    href={project.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="الموقع الإلكتروني"
                    title="الموقع الإلكتروني"
                    className="w-9 h-9 rounded-xl bg-slate-700 text-white flex items-center justify-center hover:opacity-90"
                  >
                    <Globe className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {project.offer && (project.offer.active ?? true) && (
                <div className="rounded-2xl bg-[#0A192F] text-white border border-[#D4AF37]/50 p-4 space-y-1">
                  <div className="text-[11px] font-bold text-[#F5D061]">عرض ساري</div>
                  <div className="font-extrabold text-base">{project.offer.title}</div>
                  {project.offer.details && (
                    <div className="text-xs text-slate-300">{project.offer.details}</div>
                  )}
                  <div className="flex items-center gap-3 text-sm font-black text-[#F5D061]">
                    {project.offer.priceAfter && <span>{project.offer.priceAfter}</span>}
                    {project.offer.priceBefore && (
                      <span className="text-slate-400 line-through text-xs">{project.offer.priceBefore}</span>
                    )}
                  </div>
                  {project.offer.until && (
                    <div className="text-[11px] text-slate-400">لحد {project.offer.until}</div>
                  )}
                </div>
              )}
              <ProjectReviews
                projectId={project.id}
                reviews={(db.ratings || [])
                  .filter((r) => r.projectId === project.id && r.status === "approved")
                  .map((r) => ({
                    id: r.id,
                    name: r.name,
                    stars: r.stars,
                    comment: r.comment,
                    createdAt: r.createdAt,
                  }))}
              />
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-sm">الموقع على الخريطة</h3>
              <DynamicMap
                mode="view"
                projects={[project]}
                focusId={project.id}
                heightClass="h-64"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
