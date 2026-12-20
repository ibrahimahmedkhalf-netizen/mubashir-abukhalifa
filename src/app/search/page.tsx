import Link from "next/link";
import { getDataAdapter } from "@/lib/storage";
import { Newspaper, Search as SearchIcon, Store, Hammer, Wrench, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

type Prospect = { n?: string; a?: string; p?: string };
type ProspectGroup = { id: string; name: string; items: Prospect[] };

function norm(s: string) {
  return String(s || "")
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const qRaw = (params.q || "").trim();
  const q = norm(qRaw);

  const db = await getDataAdapter().readAll();
  const legacy = (
    db as unknown as {
      legacy?: {
        daleel?: { groups?: ProspectGroup[] };
        craftsmen?: { groups?: ProspectGroup[] };
        crafts?: { groups?: ProspectGroup[] };
      };
    }
  ).legacy;

  const projects = q
    ? db.projects
        .filter((p) => p.status === "approved")
        .filter((p) => {
          const hay = norm(
            [p.name, p.description, p.categoryName, p.address, p.ownerName, p.phone].join(" ")
          );
          return hay.includes(q);
        })
        .slice(0, 20)
    : [];

  const news = q
    ? db.news
        .filter((n) => {
          const hay = norm([n.title, n.summary, n.content, n.categoryName].join(" "));
          return hay.includes(q);
        })
        .slice(0, 20)
    : [];

  const flatten = (groups?: ProspectGroup[]) =>
    (groups || []).flatMap((g) => g.items.map((it) => ({ ...it, gname: g.name })));

  const daleel = q
    ? flatten(legacy?.daleel?.groups)
        .filter((r) => norm([r.n, r.a, r.gname].join(" ")).includes(q))
        .slice(0, 20)
    : [];

  const crafts = q
    ? [...flatten(legacy?.craftsmen?.groups), ...flatten(legacy?.crafts?.groups)]
        .filter((r) => norm([r.n, r.a, r.gname].join(" ")).includes(q))
        .slice(0, 20)
    : [];

  const total = projects.length + news.length + daleel.length + crafts.length;

  return (
    <section data-mb-theme="lilac" className="mb-section max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#0A192F] text-[#F5D061] flex items-center justify-center shrink-0">
          <SearchIcon className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">البحث الشامل</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            بحث واحد في دليل المشروعات والأخبار والدليل التجاري والحرفيين
          </p>
        </div>
      </div>

      <form action="/search" method="get" className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={qRaw}
          placeholder="اكتب اسم نشاط، حرفة، خبر، أو خدمة…"
          aria-label="ابحث في المنصة"
          className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-700 text-sm"
        />
        <button
          type="submit"
          className="px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#F5D061] text-[#0A192F] font-extrabold text-sm cursor-pointer"
        >
          ابحث
        </button>
      </form>

      {!qRaw && (
        <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-500 dark:text-slate-400">
          اكتب كلمة في الخانة فوق، وهنطلع لك النتايج من كل أقسام المنصة مع بعض.
        </div>
      )}

      {qRaw && (
        <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
          {total > 0 ? `لقينا ${total} نتيجة عن «${qRaw}»` : `مفيش نتايج عن «${qRaw}»`}
        </p>
      )}

      {projects.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-extrabold">دليل المشروعات ({projects.length})</h2>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {projects.map((p) => (
              <li key={p.id}>
                <Link href={`/directory/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 group">
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate group-hover:text-[#D4AF37]">{p.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {p.categoryName} · {p.address}
                    </div>
                  </div>
                  <ArrowLeft className="w-4 h-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {news.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Newspaper className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-extrabold">الأخبار ({news.length})</h2>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {news.map((n) => (
              <li key={n.id}>
                <Link href={`/news/${n.id}`} className="flex items-center justify-between gap-3 py-2.5 group">
                  <div className="min-w-0">
                    <div className="font-bold text-sm group-hover:text-[#D4AF37]">{n.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{n.summary}</div>
                  </div>
                  <ArrowLeft className="w-4 h-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {daleel.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-extrabold">الدليل التجاري والخدمي ({daleel.length})</h2>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {daleel.map((r, i) => (
              <li key={`${r.n}-${i}`} className="py-2.5">
                <div className="font-bold text-sm">{r.n}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {[r.gname, r.a].filter(Boolean).join(" · ")}
                </div>
              </li>
            ))}
          </ul>
          <Link href={`/daleel?q=${encodeURIComponent(qRaw)}`} className="inline-block text-xs font-bold text-[#0A192F] dark:text-[#F5D061] underline">
            كل نتايج الدليل
          </Link>
        </section>
      )}

      {crafts.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Hammer className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-extrabold">الحرفيون وأصحاب الحرف ({crafts.length})</h2>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {crafts.map((r, i) => (
              <li key={`${r.n}-${i}`} className="py-2.5">
                <div className="font-bold text-sm">{r.n}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {[r.gname, r.a].filter(Boolean).join(" · ")}
                </div>
              </li>
            ))}
          </ul>
          <Link href={`/craftsmen?q=${encodeURIComponent(qRaw)}`} className="inline-block text-xs font-bold text-[#0A192F] dark:text-[#F5D061] underline">
            كل نتايج الحرفيين
          </Link>
        </section>
      )}
    </section>
  );
}
