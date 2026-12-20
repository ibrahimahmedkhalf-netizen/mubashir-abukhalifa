import Link from "next/link";
import { MapPin, Phone, Search, Store, UserPlus } from "lucide-react";
import { getDataAdapter } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Prospect = { n?: string; a?: string; p?: string; src?: string };
type ProspectGroup = { id: string; name: string; items: Prospect[] };

function telHref(p?: string) {
  const d = String(p || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) return "tel:+" + d.slice(2);
  if (d.startsWith("20")) return "tel:+" + d;
  if (d.startsWith("0")) return "tel:+20" + d.slice(1);
  return "tel:" + d;
}

function waHref(p?: string) {
  const d = String(p || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) return "https://wa.me/" + d.slice(2);
  if (d.startsWith("20")) return "https://wa.me/" + d;
  if (d.startsWith("0")) return "https://wa.me/20" + d.slice(1);
  return "https://wa.me/" + d;
}

export default async function DaleelPage({
  searchParams,
}: {
  searchParams: Promise<{ g?: string; q?: string }>;
}) {
  const params = await searchParams;
  const activeGroup = params.g || "all";
  const q = (params.q || "").trim().toLowerCase();

  const db = await getDataAdapter().readAll();
  const legacy = (db as unknown as { legacy?: { daleel?: { read_on?: string; groups?: ProspectGroup[] } } }).legacy;
  const groups = legacy?.daleel?.groups || [];
  const readOn = legacy?.daleel?.read_on || "";

  let rows = groups.flatMap((g) => g.items.map((it) => ({ ...it, gid: g.id, gname: g.name })));
  if (activeGroup !== "all") rows = rows.filter((r) => r.gid === activeGroup);
  if (q) {
    rows = rows.filter(
      (r) =>
        (r.n || "").toLowerCase().includes(q) ||
        (r.a || "").toLowerCase().includes(q) ||
        (r.gname || "").toLowerCase().includes(q)
    );
  }
  const withPhone = rows.filter((r) => r.p).length;

  return (
    <section data-mb-theme="lilac" className="mb-section max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black">دليلك: أنشطة أبو خليفة والقرى</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {rows.length.toLocaleString("ar-EG")} نشاط بالاسم والنوع والمنطقة، منهم {withPhone.toLocaleString("ar-EG")} برقم
              {readOn ? ` · آخر تحديث ${readOn}` : ""}
            </p>
          </div>
        </div>

        <form method="GET" className="flex items-center gap-2">
          {activeGroup !== "all" && <input type="hidden" name="g" value={activeGroup} />}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={params.q || ""}
              placeholder="اسم نشاط أو نوعه أو منطقته..."
              className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0A192F] text-white text-sm font-bold cursor-pointer">
            بحث
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/daleel"
          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeGroup === "all"
              ? "bg-[#0A192F] text-[#F5D061]"
              : "bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]"
          }`}
        >
          كل الأنواع
        </Link>
        {groups.map((g) => (
          <Link
            key={g.id}
            href={`/daleel?g=${g.id}`}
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

      {rows.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-10 text-center">
          <p className="text-slate-500 font-bold">مفيش نشاط مطابق للبحث.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((r, i) => (
            <div
              key={`${r.gid}-${r.n}-${i}`}
              className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-extrabold text-base leading-snug">{r.n}</h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 shrink-0">
                  {r.gname}
                </span>
              </div>
              {r.a && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{r.a}</span>
                </div>
              )}
              {r.p && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span dir="ltr">{r.p}</span>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {r.p && telHref(r.p) && (
                  <a
                    href={telHref(r.p)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    اتصال
                  </a>
                )}
                {r.p && waHref(r.p) && (
                  <a
                    href={waHref(r.p)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-[#25D366] text-white text-xs font-bold"
                  >
                    واتساب
                  </a>
                )}
                <Link
                  href={`/register?name=${encodeURIComponent(r.n || "")}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#D4AF37] text-[#0A192F] text-xs font-extrabold"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  ده نشاطك؟ سجّله
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl bg-[#0A192F] text-white border border-[#D4AF37]/40 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="font-extrabold text-lg sm:text-xl">نشاطك مش مسجّل؟</h2>
          <p className="text-sm text-slate-300 mt-1">
            سجّله بالصور والمواعيد والأرقام، وبعد المراجعة يظهر في دليل المنصة.
          </p>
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
