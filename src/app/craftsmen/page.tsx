import Link from "next/link";
import { Hammer, Wrench } from "lucide-react";
import { getDataAdapter } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Group = { id: string; name: string; icon?: string; items: string[] };
type Section = { id?: string; name?: string; tagline?: string; rule?: string };

export default async function CraftsmenPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; g?: string }>;
}) {
  const params = await searchParams;
  const tab = params.tab === "crafts" ? "crafts" : "craftsmen";

  const db = await getDataAdapter().readAll();
  const legacy = (db as unknown as {
    legacy?: { craftsmen?: { section?: Section; groups?: Group[] }; crafts?: { section?: Section; groups?: Group[] } };
  }).legacy;

  const source = tab === "crafts" ? legacy?.crafts : legacy?.craftsmen;
  const groups = source?.groups || [];
  const activeGroup = params.g || "all";
  const shown = activeGroup === "all" ? groups : groups.filter((g) => g.id === activeGroup);
  const totalSpecs = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <section data-mb-theme="teal" className="mb-section max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
          <Hammer className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">الحرفيين والمهن الحرة</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {groups.length.toLocaleString("ar-EG")} مجموعة و{totalSpecs.toLocaleString("ar-EG")} تخصص في أبو خليفة والقرى
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/craftsmen"
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            tab === "craftsmen"
              ? "bg-[#0A192F] text-[#F5D061]"
              : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
          }`}
        >
          الحرفيين والمهن الحرة
        </Link>
        <Link
          href="/craftsmen?tab=crafts"
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            tab === "crafts"
              ? "bg-[#0A192F] text-[#F5D061]"
              : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
          }`}
        >
          المهن الحرة
        </Link>
      </div>

      {source?.section?.rule && (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 text-sm text-slate-600 dark:text-slate-300">
          {source.section.rule}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/craftsmen${tab === "crafts" ? "?tab=crafts" : ""}`}
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeGroup === "all"
              ? "bg-[#D4AF37] text-[#0A192F]"
              : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
          }`}
        >
          كل المجموعات
        </Link>
        {groups.map((g) => (
          <Link
            key={g.id}
            href={`/craftsmen?${tab === "crafts" ? "tab=crafts&" : ""}g=${g.id}`}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              activeGroup === g.id
                ? "bg-[#D4AF37] text-[#0A192F]"
                : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
            }`}
          >
            {g.name}
          </Link>
        ))}
      </div>

      <div className="space-y-6">
        {shown.map((g) => (
          <section
            key={g.id}
            className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3"
          >
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="font-extrabold text-lg">
                {g.icon ? `${g.icon} ` : ""}
                {g.name}
              </h2>
              <span className="text-xs text-slate-400">({g.items.length} تخصص)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {g.items.map((item) => (
                <Link
                  key={item}
                  href={`/directory?q=${encodeURIComponent(item)}`}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-bold hover:border-[#D4AF37] transition-colors"
                >
                  {item}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="rounded-2xl bg-[#0A192F] text-white border border-[#D4AF37]/40 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="font-extrabold text-lg sm:text-xl">حرفي أو صاحب مهنة؟</h2>
          <p className="text-sm text-slate-300 mt-1">سجّل نفسك في القسم المناسب، وبعد المراجعة يظهر اسمك ورقمك للناس.</p>
        </div>
        <Link
          href="/add-project"
          className="shrink-0 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm"
        >
          سجّل نشاطك
        </Link>
      </div>
    </section>
  );
}
