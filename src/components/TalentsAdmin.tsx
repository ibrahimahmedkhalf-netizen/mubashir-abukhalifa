"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Save, Loader2, Sparkles } from "lucide-react";

type TalentItem = {
  id: string;
  name: string;
  talent: string;
  kind?: string;
  area?: string;
  about?: string;
  photos?: string[];
  verified?: boolean;
};

const EMPTY: TalentItem = { id: "", name: "", talent: "", kind: "", area: "", about: "" };

export function TalentsAdmin() {
  const [items, setItems] = useState<TalentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [draft, setDraft] = useState<TalentItem>(EMPTY);

  const load = () =>
    fetch("/api/admin/talents")
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const save = async (item: TalentItem, isNew: boolean) => {
    setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/admin/talents", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const data = await res.json();
      if (!res.ok) setMsg(data.error || "حصل خطأ");
      else { setMsg(isNew ? "اتضافت الموهبة" : "اتحفظت التعديلات"); setDraft(EMPTY); await load(); }
    } finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("متأكد إنك عايز تمسح الموهبة دي؟")) return;
    setBusy(true);
    const res = await fetch(`/api/admin/talents?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) { setMsg("اتمسحت"); await load(); } else setMsg("مقدرتش أمسح");
    setBusy(false);
  };

  if (loading) return <div className="p-6 text-sm text-slate-400"><Loader2 className="w-4 h-4 inline animate-spin" /> بجيب المواهب…</div>;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="font-extrabold text-sm">إضافة موهبة</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="الاسم" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={draft.talent} onChange={(e) => setDraft({ ...draft, talent: e.target.value })} placeholder="التخصص (زي: كتابة وقصة)" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })} placeholder="النوع (فنية / رياضية …)" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
          <input value={draft.area} onChange={(e) => setDraft({ ...draft, area: e.target.value })} placeholder="المنطقة" className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
        </div>
        <textarea value={draft.about} onChange={(e) => setDraft({ ...draft, about: e.target.value })} placeholder="نبذة" rows={2} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
        <button onClick={() => save(draft, true)} disabled={busy || !draft.name.trim() || !draft.talent.trim()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D4AF37] text-[#0A192F] font-extrabold text-sm disabled:opacity-50">
          <Plus className="w-4 h-4" /> إضافة
        </button>
      </div>

      {msg && <div className="text-xs font-bold text-[#F5D061]">{msg}</div>}

      <div className="space-y-2">
        {items.length === 0 && <p className="text-sm text-slate-400">مفيش مواهب مضافة.</p>}
        {items.map((t) => (
          <div key={t.id} className="rounded-2xl bg-white dark:bg-[#0D1C33] border border-slate-200 dark:border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-extrabold text-sm truncate">{t.name} <span className="text-[#D4AF37] text-xs">· {t.talent}</span></div>
                <div className="text-[11px] text-slate-400">{t.kind || "—"} · {t.area || "—"} · {t.id}</div>
              </div>
              <button onClick={() => remove(t.id)} className="shrink-0 p-2 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10" aria-label="مسح">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <details>
              <summary className="text-xs cursor-pointer text-slate-400">تعديل</summary>
              <TalentEditor item={t} busy={busy} onSave={(v) => save(v, false)} />
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}

function TalentEditor({ item, busy, onSave }: { item: TalentItem; busy: boolean; onSave: (v: TalentItem) => void }) {
  const [v, setV] = useState<TalentItem>(item);
  return (
    <div className="mt-2 space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
        <input value={v.talent} onChange={(e) => setV({ ...v, talent: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
        <input value={v.kind || ""} onChange={(e) => setV({ ...v, kind: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
        <input value={v.area || ""} onChange={(e) => setV({ ...v, area: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
      </div>
      <textarea value={v.about || ""} onChange={(e) => setV({ ...v, about: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0A192F] border border-slate-200 dark:border-slate-700 text-sm" />
      <button onClick={() => onSave(v)} disabled={busy} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#112A4E] text-white text-xs font-bold border border-[#D4AF37]/40">
        <Save className="w-3.5 h-3.5" /> حفظ
      </button>
    </div>
  );
}
