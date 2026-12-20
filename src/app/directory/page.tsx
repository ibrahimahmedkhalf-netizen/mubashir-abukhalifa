import Link from "next/link";
import { Phone, PlusCircle, Search, Store } from "lucide-react";
import { getDataAdapter } from "@/lib/storage";
import { ProjectCard } from "@/components/ProjectCard";
import { Project } from "@/types";

export const dynamic = "force-dynamic";

const AREA_CHIPS = [
  { id: "all", label: "كل المنطقة" },
  { id: "abu", label: "أبوخليفة" },
  { id: "qantara", label: "القنطرة غرب" },
  { id: "villages", label: "القرى والضواحي" },
];

function norm(t: string) {
  return String(t || "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
}

function areaOf(p: Project) {
  const t = norm((p.address || "") + " " + (p.name || ""));
  if (/ابو ?خليفه|الجبسات|الجباسات/.test(t)) return "abu";
  if (/القنطره ?غرب/.test(t)) return "qantara";
  return "villages";
}

function countByArea(projects: Project[], id: string) {
  if (id === "all") return projects.length;
  return projects.filter((p) => areaOf(p) === id).length;
}

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; sub?: string; area?: string }>;
}) {
  const params = await searchParams;
  const activeCategory = params.category || "all";
  const q = (params.q || "").trim().toLowerCase();
  const activeSub = params.sub || "";
  const activeArea = params.area || "all";

  const db = await getDataAdapter().readAll();
  const categories = db.categories.filter((c) => c.type === "project");
  const legacy = (db as unknown as {
    legacy?: {
      hotlines?: Array<{ label: string; num: string }>;
      subs?: Record<string, { label?: string; items?: string[] }>;
    };
  }).legacy;
  const hotlines = legacy?.hotlines || [];
  const ratingOf = (projectId: string) => {
    const list = (db.ratings || []).filter((r) => r.projectId === projectId && r.status === "approved");
    if (list.length === 0) return undefined;
    const avg = Math.round((list.reduce((n, r) => n + r.stars, 0) / list.length) * 10) / 10;
    return { avg, count: list.length };
  };
  const subGroup = activeCategory !== "all" ? legacy?.subs?.[activeCategory] : undefined;
  const subTypes = subGroup?.items || [];
  const subLabel = subGroup?.label || "النوع";

  let projects = db.projects.filter((p) => p.status === "approved");
  const areaBase = projects.filter((p) => activeCategory === "all" || p.categorySlug === activeCategory);

  if (activeCategory !== "all") {
    projects = projects.filter((p) => p.categorySlug === activeCategory);
  }
  if (q) {
    projects = projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
    );
  }
  if (activeSub) {
    const needle = activeSub.toLowerCase();
    projects = projects.filter(
      (p) =>
        String((p as unknown as { legacySub?: string }).legacySub || "").toLowerCase().includes(needle) ||
        p.description.toLowerCase().includes(needle)
    );
  }
  if (activeArea !== "all") {
    projects = projects.filter((p) => areaOf(p) === activeArea);
  }

  projects = [...projects].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <section data-mb-theme="lilac" className="mb-section max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black">دليل مشروعات ومحلات أبو خليفة</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              ابحث عن المطاعم، الصيدليات، العيادات، الورش، وجميع الخدمات المعتمدة بالمدينة
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <form method="GET" className="flex items-center gap-2">
            {activeCategory !== "all" && (
              <input type="hidden" name="category" value={activeCategory} />
            )}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                name="q"
                defaultValue={params.q || ""}
                placeholder="اسم المحل أو النشاط..."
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

          <Link
            href="/add-project"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] text-sm font-extrabold transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>أضف مشروعك</span>
          </Link>
        </div>
      </div>

      {/* قائمة الأقسام */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/directory"
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeCategory === "all"
              ? "bg-[#0A192F] text-[#F5D061]"
              : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
          }`}
        >
          جميع الأقسام
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/directory?category=${cat.slug}`}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              activeCategory === cat.slug
                ? "bg-[#D4AF37] text-[#0A192F]"
                : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
            }`}
          >
            {cat.name}
          </Link>
        ))}
        <Link
          href="/daleel"
          className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-[#0D1C33] border border-dashed border-[#D4AF37] hover:border-solid transition-colors"
        >
          دليلك (أنشطة غير مسجلة)
        </Link>
        <Link
          href="/craftsmen"
          className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-[#0D1C33] border border-dashed border-[#D4AF37] hover:border-solid transition-colors"
        >
          الحرفيين والمهن
        </Link>
      </div>

      {/* شرائح المنطقة والأنواع الفرعية والأرقام المهمة */}
      <div className="flex flex-wrap gap-2">
        {AREA_CHIPS.map((a) => (
          <Link
            key={a.id}
            href={`/directory?${activeCategory !== "all" ? `category=${activeCategory}&` : ""}${
              a.id !== "all" ? `area=${a.id}` : ""
            }`}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              activeArea === a.id
                ? "bg-[#D4AF37] text-[#0A192F]"
                : "bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
            }`}
          >
            {a.label} ({countByArea(areaBase, a.id)})
          </Link>
        ))}
      </div>

      {subTypes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <span className="px-2 py-2 text-xs font-bold text-slate-500">{subLabel}:</span>
          {subTypes.map((item) => (
            <Link
              key={item}
              href={`/directory?category=${activeCategory}&sub=${encodeURIComponent(item)}`}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                activeSub === item
                  ? "bg-[#D4AF37] text-[#0A192F] border-[#D4AF37]"
                  : "bg-white dark:bg-[#0D1C33] border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
              }`}
            >
              {item}
            </Link>
          ))}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="text-slate-500 font-bold">لا توجد مشروعات منشورة في هذا القسم حالياً.</p>
          <Link
            href="/add-project"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] font-bold text-sm"
          >
            كن أول من يضيف مشروعه هنا
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} rating={ratingOf(project.id)} />
          ))}
        </div>
      )}

      {/* أرقام مهمة وطوارئ */}
      {hotlines.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-extrabold text-lg">أرقام مهمة وطوارئ</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {hotlines.map((h) => (
              <a
                key={h.num + h.label}
                href={`tel:${h.num}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-center hover:border-[#DC2626] transition-colors"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{h.label}</div>
                <div className="text-xl font-black text-[#DC2626]" dir="ltr">
                  {h.num}
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
